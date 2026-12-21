import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type UserRole = "guest" | "admin";

export interface AuthUserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  guestId?: string;
  passwordHash: string;
  createdAt: string;
}

export interface AdminCredentialRecord {
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicAuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  guestId?: string;
}

export interface AuthStoreData {
  users: AuthUserRecord[];
  adminCredential: AdminCredentialRecord | null;
}

export interface AuthStatus {
  adminConfigured: boolean;
  needsAdminSetup: boolean;
  adminEnvOverride: boolean;
  adminEmailHint: string | null;
}

interface SessionRecord {
  user: PublicAuthUser;
  expiresAt: number;
}

const AUTH_FILE = path.resolve(process.cwd(), ".hammer-auth.json");
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sessions = new Map<string, SessionRecord>();
let cachedAuthData: AuthStoreData | null = null;

// --- Pure helpers (unit-testable) ---

export function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && EMAIL_RE.test(email);
}

export function validatePasswordStrength(password: unknown): { ok: boolean; error?: string } {
  const pw = String(password ?? "");
  if (pw.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters long." };
  }
  if (pw.length > 128) {
    return { ok: false, error: "Password must be 128 characters or fewer." };
  }
  return { ok: true };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function safeCompareSecret(input: string, secret: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function toPublicUser(user: Pick<AuthUserRecord, "id" | "email" | "name" | "role" | "guestId">): PublicAuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    ...(user.guestId ? { guestId: user.guestId } : {}),
  };
}

export function computeAuthStatus(
  data: AuthStoreData,
  envPasscode: string | undefined,
): AuthStatus {
  const hasEnvPasscode = Boolean(envPasscode && envPasscode.trim().length > 0);
  const hasClaimedAdmin = Boolean(data.adminCredential?.passwordHash);
  return {
    adminConfigured: hasEnvPasscode || hasClaimedAdmin,
    needsAdminSetup: !hasEnvPasscode && !hasClaimedAdmin,
    adminEnvOverride: hasEnvPasscode,
    adminEmailHint: data.adminCredential?.email ?? null,
  };
}

// --- Persistence ---

export function loadAuthData(): AuthStoreData {
  if (cachedAuthData) return cachedAuthData;
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8")) as Partial<AuthStoreData>;
      cachedAuthData = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        adminCredential: parsed.adminCredential ?? null,
      };
      return cachedAuthData;
    }
  } catch {
    // Fall through to empty auth store if unreadable
  }
  cachedAuthData = { users: [], adminCredential: null };
  return cachedAuthData;
}

export function saveAuthData(data: AuthStoreData): AuthStoreData {
  cachedAuthData = data;
  fs.writeFileSync(AUTH_FILE, JSON.stringify(data, null, 2), "utf8");
  return data;
}

export function getAuthStatus(): AuthStatus {
  return computeAuthStatus(loadAuthData(), process.env.HAMMER_ADMIN_PASSCODE);
}

// --- Sessions (opaque random token, SHA-256 hashed in server memory) ---

export function createSession(user: PublicAuthUser): string {
  // Prune expired entries opportunistically
  const now = Date.now();
  for (const [key, rec] of sessions.entries()) {
    if (rec.expiresAt <= now) sessions.delete(key);
  }
  const rawToken = crypto.randomBytes(32).toString("hex");
  sessions.set(hashSessionToken(rawToken), {
    user: { ...user },
    expiresAt: now + SESSION_TTL_MS,
  });
  return rawToken;
}

export function getSessionFromToken(token: string | undefined | null): PublicAuthUser | null {
  if (!token || typeof token !== "string") return null;
  const key = hashSessionToken(token);
  const record = sessions.get(key);
  if (!record) return null;
  if (record.expiresAt <= Date.now()) {
    sessions.delete(key);
    return null;
  }
  return record.user;
}

export function destroySession(token: string | undefined | null): void {
  if (!token || typeof token !== "string") return;
  sessions.delete(hashSessionToken(token));
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== "string") return null;
  const match = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

// --- Account operations ---

export function registerGuestAccount(params: {
  name: string;
  email: string;
  password: string;
  guestId: string;
}): { ok: true; user: PublicAuthUser; token: string } | { ok: false; status: number; error: string } {
  const name = String(params.name ?? "").trim();
  const email = normalizeEmail(params.email);
  const password = String(params.password ?? "");

  if (name.length < 2 || name.length > 80) {
    return { ok: false, status: 400, error: "Please enter your full name (2–80 characters)." };
  }
  if (!isValidEmail(email)) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }
  const pwCheck = validatePasswordStrength(password);
  if (!pwCheck.ok) {
    return { ok: false, status: 400, error: pwCheck.error || "Invalid password." };
  }

  const data = loadAuthData();
  if (data.users.some((u) => u.email === email)) {
    return { ok: false, status: 409, error: "An account with this email already exists." };
  }

  const record: AuthUserRecord = {
    id: `USR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    email,
    name,
    role: "guest",
    guestId: params.guestId,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  data.users.push(record);
  saveAuthData(data);

  const pub = toPublicUser(record);
  const token = createSession(pub);
  return { ok: true, user: pub, token };
}

export function authenticateGuest(
  rawEmail: unknown,
  rawPassword: unknown,
): { ok: true; user: PublicAuthUser; token: string } | { ok: false; status: number; error: string } {
  const email = normalizeEmail(rawEmail);
  const password = String(rawPassword ?? "");
  if (!email || !password) {
    return { ok: false, status: 400, error: "Email and password are required." };
  }
  const data = loadAuthData();
  const user = data.users.find((u) => u.role === "guest" && u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, status: 401, error: "Invalid email or password." };
  }
  const pub = toPublicUser(user);
  const token = createSession(pub);
  return { ok: true, user: pub, token };
}

export function setupFirstAdmin(params: {
  email: unknown;
  name?: unknown;
  password: unknown;
  confirmPassword?: unknown;
}): { ok: true; user: PublicAuthUser; token: string } | { ok: false; status: number; error: string } {
  const data = loadAuthData();
  const status = computeAuthStatus(data, process.env.HAMMER_ADMIN_PASSCODE);
  if (!status.needsAdminSetup) {
    return {
      ok: false,
      status: 409,
      error: "Admin access is already configured. Please sign in with your administrator credentials.",
    };
  }

  const email = normalizeEmail(params.email);
  const name = String(params.name ?? "Duty Manager").trim() || "Duty Manager";
  const password = String(params.password ?? "");
  if (!isValidEmail(email)) {
    return { ok: false, status: 400, error: "Please enter a valid administrator email." };
  }
  if (name.length > 80) {
    return { ok: false, status: 400, error: "Administrator name is too long." };
  }
  const pwCheck = validatePasswordStrength(password);
  if (!pwCheck.ok) {
    return { ok: false, status: 400, error: pwCheck.error || "Invalid password." };
  }
  if (params.confirmPassword !== undefined && password !== String(params.confirmPassword)) {
    return { ok: false, status: 400, error: "Passwords do not match." };
  }

  data.adminCredential = {
    email,
    name,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  saveAuthData(data);

  const pub: PublicAuthUser = {
    id: "ADMIN-PRIMARY",
    email,
    name,
    role: "admin",
  };
  const token = createSession(pub);
  return { ok: true, user: pub, token };
}

export function authenticateAdmin(
  rawEmail: unknown,
  rawPassword: unknown,
): { ok: true; user: PublicAuthUser; token: string } | { ok: false; status: number; error: string } {
  const email = normalizeEmail(rawEmail);
  const password = String(rawPassword ?? "");
  const data = loadAuthData();
  const envPasscode = process.env.HAMMER_ADMIN_PASSCODE?.trim();
  const status = computeAuthStatus(data, envPasscode);

  if (status.needsAdminSetup) {
    return {
      ok: false,
      status: 403,
      error: "Administrator access has not been claimed yet. Complete first-run setup first.",
    };
  }
  if (!password) {
    return { ok: false, status: 400, error: "Administrator password is required." };
  }

  // Env passcode always overrides any claimed fallback hash
  if (envPasscode) {
    if (!safeCompareSecret(password, envPasscode)) {
      return { ok: false, status: 401, error: "Invalid administrator credentials." };
    }
    const adminEmail = isValidEmail(email) ? email : data.adminCredential?.email || "admin@hammer.hotel";
    const pub: PublicAuthUser = {
      id: "ADMIN-ENV",
      email: adminEmail,
      name: data.adminCredential?.name || "Duty Manager",
      role: "admin",
    };
    const token = createSession(pub);
    return { ok: true, user: pub, token };
  }

  const cred = data.adminCredential;
  if (!cred) {
    return { ok: false, status: 403, error: "Administrator credentials not configured." };
  }
  if (!email || cred.email !== email) {
    return { ok: false, status: 401, error: "Invalid administrator credentials." };
  }
  if (!verifyPassword(password, cred.passwordHash)) {
    return { ok: false, status: 401, error: "Invalid administrator credentials." };
  }

  const pub: PublicAuthUser = {
    id: "ADMIN-PRIMARY",
    email: cred.email,
    name: cred.name,
    role: "admin",
  };
  const token = createSession(pub);
  return { ok: true, user: pub, token };
}
