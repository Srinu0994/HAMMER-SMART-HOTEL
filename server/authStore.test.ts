import test from "node:test";
import assert from "node:assert/strict";
import {
  computeAuthStatus,
  createSession,
  destroySession,
  extractBearerToken,
  getSessionFromToken,
  hashPassword,
  hashSessionToken,
  isValidEmail,
  normalizeEmail,
  safeCompareSecret,
  validatePasswordStrength,
  verifyPassword,
} from "./authStore";

test("password hashing verifies matching secret and rejects wrong secret", () => {
  const hash = hashPassword("CorrectHorse99!");
  assert.ok(hash.includes(":"));
  assert.equal(verifyPassword("CorrectHorse99!", hash), true);
  assert.equal(verifyPassword("WrongPassword1!", hash), false);
  assert.equal(verifyPassword("CorrectHorse99!", "malformed"), false);
});

test("normalizeEmail, isValidEmail, and validatePasswordStrength enforce bounds", () => {
  assert.equal(normalizeEmail("  Guest@Hammer.Hotel "), "guest@hammer.hotel");
  assert.equal(isValidEmail("guest@hammer.hotel"), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(validatePasswordStrength("short").ok, false);
  assert.equal(validatePasswordStrength("validpass1").ok, true);
});

test("safeCompareSecret compares secrets using constant-time digest", () => {
  assert.equal(safeCompareSecret("secret-code-123", "secret-code-123"), true);
  assert.equal(safeCompareSecret("secret-code-124", "secret-code-123"), false);
});

test("computeAuthStatus enforces first-run setup and env override", () => {
  const empty = { users: [], adminCredential: null };
  assert.deepEqual(computeAuthStatus(empty, undefined), {
    adminConfigured: false,
    needsAdminSetup: true,
    adminEnvOverride: false,
    adminEmailHint: null,
  });

  const claimed = {
    users: [],
    adminCredential: {
      email: "manager@hammer.hotel",
      name: "Duty Manager",
      passwordHash: "salt:hash",
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  };
  assert.equal(computeAuthStatus(claimed, undefined).needsAdminSetup, false);
  assert.equal(computeAuthStatus(claimed, "env-secret").adminEnvOverride, true);
});

test("session lifecycle creates, resolves, extracts bearer, and destroys tokens", () => {
  const token = createSession({
    id: "USR-1",
    email: "guest@hammer.hotel",
    name: "Elena Vance",
    role: "guest",
    guestId: "guest-elena",
  });
  assert.notEqual(hashSessionToken(token), token);
  assert.equal(extractBearerToken(`Bearer ${token}`), token);
  assert.equal(extractBearerToken("Basic abc123"), null);
  assert.equal(getSessionFromToken(token)?.email, "guest@hammer.hotel");
  destroySession(token);
  assert.equal(getSessionFromToken(token), null);
});
