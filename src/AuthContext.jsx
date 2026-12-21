import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Keep bearer token strictly in JS/React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [adminStatus, setAdminStatus] = useState({
    adminConfigured: false,
    needsAdminSetup: false,
    adminEnvOverride: false,
    adminEmailHint: null,
  });
  const [loading, setLoading] = useState(true);

  const authHeaders = useCallback(
    (extra = {}) => ({
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  const refreshAuthStatus = useCallback(
    async (bearerOverride) => {
      const activeToken = bearerOverride !== undefined ? bearerOverride : token;
      try {
        const res = await fetch("/api/auth/me", {
          headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
        });
        if (!res.ok) return;
        const json = await res.json();
        setAdminStatus({
          adminConfigured: Boolean(json.adminConfigured),
          needsAdminSetup: Boolean(json.needsAdminSetup),
          adminEnvOverride: Boolean(json.adminEnvOverride),
          adminEmailHint: json.adminEmailHint || null,
        });
        if (json.user) {
          setUser(json.user);
        } else if (activeToken) {
          setToken(null);
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    refreshAuthStatus(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginGuest = useCallback(async ({ email, password }) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Sign in failed.");
    setToken(json.token);
    setUser(json.user);
    return json.user;
  }, []);

  const registerGuest = useCallback(async ({ name, email, password, language }) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, language }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Account creation failed.");
    setToken(json.token);
    setUser(json.user);
    return json.user;
  }, []);

  const setupAdmin = useCallback(async ({ name, email, password, confirmPassword }) => {
    const res = await fetch("/api/auth/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, confirmPassword }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Administrator setup failed.");
    setToken(json.token);
    setUser(json.user);
    setAdminStatus({
      adminConfigured: true,
      needsAdminSetup: false,
      adminEnvOverride: Boolean(json.adminEnvOverride),
      adminEmailHint: json.adminEmailHint || email,
    });
    return json.user;
  }, []);

  const loginAdmin = useCallback(async ({ email, password }) => {
    const res = await fetch("/api/auth/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Administrator sign in failed.");
    setToken(json.token);
    setUser(json.user);
    return json.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } finally {
      setToken(null);
      setUser(null);
      refreshAuthStatus(null);
    }
  }, [token, refreshAuthStatus]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === "admin",
        isGuest: user?.role === "guest",
        adminStatus,
        authHeaders,
        refreshAuthStatus,
        loginGuest,
        registerGuest,
        setupAdmin,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
