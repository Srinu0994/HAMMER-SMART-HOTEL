import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, Shield } from "lucide-react";
import { Photo } from "./ui";
import { useAuth } from "./AuthContext";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "it", label: "Italiano" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
];

export function GuestLogin() {
  const { user, isAuthenticated, isAdmin, loginGuest, registerGuest, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || "/concierge";

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [language, setLanguage] = useState("en");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        await registerGuest({ name, email, password, language });
      } else {
        await loginGuest({ email, password });
      }
      navigate(fromPath.startsWith("/operations") ? "/concierge" : fromPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hm-auth-page hm-auth-guest">
      <div className="hm-auth-split">
        <aside className="hm-auth-visual">
          <Photo id="salon" alt="Morning light inside the HAMMER coastal salon" eager />
          <div className="hm-auth-visual-copy">
            <span className="hm-kicker">HAMMER · Guest Account</span>
            <h1>Your stay, coordinated in one place.</h1>
            <p>
              Sign in to message your personal concierge, save dietary and room preferences
              with consent, follow airport pickups, and review your itemized folio.
            </p>
            <ul className="hm-auth-list">
              <li>Private multi-agent concierge requests in EN, IT, FR, or ES</li>
              <li>Real-time updates for dining, housekeeping, and maintenance tasks</li>
              <li>Clear itemized folio and approval status before any charge posts</li>
            </ul>
          </div>
        </aside>

        <section className="hm-auth-panel" aria-label="Guest account authentication">
          {isAuthenticated ? (
            <div className="hm-auth-card">
              <span className="hm-kicker">Signed In</span>
              <h2>{user.name}</h2>
              <p className="hm-sub" style={{ marginBottom: 20 }}>
                {user.email} · {isAdmin ? "Administrator session" : "Guest account"}
              </p>
              <div className="hm-auth-actions-stack">
                <Link className="hm-btn primary" to="/concierge">
                  Open My Concierge <ArrowRight size={15} aria-hidden="true" />
                </Link>
                {isAdmin && (
                  <Link className="hm-btn" to="/operations">
                    Open Operations Dashboard
                  </Link>
                )}
                <button type="button" className="hm-btn" onClick={() => logout()}>
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="hm-auth-card">
              <div className="hm-auth-head">
                <span className="hm-kicker">Guest Portal</span>
                <h2>{mode === "login" ? "Guest Sign In" : "Create Guest Account"}</h2>
                <p className="hm-sub">
                  {mode === "login"
                    ? "Access your stay profile, concierge thread, and itemized folio."
                    : "Register a personal account to link your stay or request a room."}
                </p>
              </div>

              <div className="hm-auth-tabs" role="tablist" aria-label="Account mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "login"}
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "register"}
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="hm-error" style={{ margin: "0 0 16px" }} role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="hm-auth-form">
                {mode === "register" && (
                  <div className="hm-field">
                    <label htmlFor="guest-name">Full name</label>
                    <input
                      id="guest-name"
                      className="hm-input"
                      type="text"
                      autoComplete="name"
                      placeholder="Elena Vance"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="hm-field">
                  <label htmlFor="guest-email">Email address</label>
                  <input
                    id="guest-email"
                    className="hm-input"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="hm-field">
                  <label htmlFor="guest-password">Password</label>
                  <div className="hm-pw-wrap">
                    <input
                      id="guest-password"
                      className="hm-input"
                      type={showPw ? "text" : "password"}
                      autoComplete={mode === "register" ? "new-password" : "current-password"}
                      placeholder={mode === "register" ? "Minimum 8 characters" : "Enter your password"}
                      minLength={mode === "register" ? 8 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="hm-pw-toggle"
                      aria-label={showPw ? "Hide password" : "Show password"}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {mode === "register" && (
                  <div className="hm-field">
                    <label htmlFor="guest-language">Preferred language</label>
                    <select
                      id="guest-language"
                      className="hm-select"
                      style={{ width: "100%" }}
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button type="submit" className="hm-btn primary hm-auth-submit" disabled={busy}>
                  {busy
                    ? "Signing in…"
                    : mode === "login"
                      ? "Sign In to My Stay"
                      : "Create Guest Account"}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </form>

              <p className="hm-auth-note">
                Arriving with an existing reservation? Register with your booking email to link
                your stay profile and folio automatically.
              </p>

              <div className="hm-auth-switch-portal">
                <Shield size={14} aria-hidden="true" />
                <span>Hotel staff or duty manager?</span>
                <Link to="/admin/login">Go to Admin Login</Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
