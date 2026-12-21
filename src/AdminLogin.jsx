import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, ShieldCheck, ArrowLeft, ArrowRight } from "lucide-react";
import { useAuth } from "./AuthContext";

export function AdminLogin() {
  const {
    user,
    isAuthenticated,
    isAdmin,
    adminStatus,
    loading,
    setupAdmin,
    loginAdmin,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || "/operations";

  const [name, setName] = useState("Duty Manager");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isSetupMode = adminStatus.needsAdminSetup;
  const usesEnvPasscode = adminStatus.adminEnvOverride;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isSetupMode) {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        await setupAdmin({ name, email, password, confirmPassword });
      } else {
        await loginAdmin({ email, password });
      }
      navigate(fromPath.startsWith("/admin") ? "/operations" : fromPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Administrator authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hm-auth-page hm-auth-admin">
      <div className="hm-admin-shell">
        <aside className="hm-admin-brief">
          <div className="hm-admin-badge">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Restricted Staff Portal</span>
          </div>
          <h1>HAMMER Operations Control</h1>
          <p>
            Dedicated administrator sign-in for duty managers, front-desk supervisors, and
            department leads overseeing autonomous hotel workflows.
          </p>

          <div className="hm-admin-scope">
            <div className="hm-admin-scope-title">Authorized Controls</div>
            <ul>
              <li>Review and execute financial charges, waivers, and room moves</li>
              <li>Monitor SLA countdowns and escalate maintenance breaches</li>
              <li>Assign staff, manage fleet readiness, and update menu stock</li>
              <li>Inspect complete guest folios and operational audit history</li>
            </ul>
          </div>

          <div className="hm-admin-return">
            <Link to="/login">
              <ArrowLeft size={14} aria-hidden="true" />
              Looking for your stay? Guest Sign In
            </Link>
          </div>
        </aside>

        <section className="hm-admin-panel" aria-label="Administrator authentication">
          {loading ? (
            <div className="hm-admin-card">
              <p style={{ color: "#c9d6d0", margin: 0 }}>Checking portal status…</p>
            </div>
          ) : isAuthenticated && isAdmin ? (
            <div className="hm-admin-card">
              <div className="hm-admin-card-head">
                <span className="hm-admin-kicker">Active Admin Session</span>
                <h2>{user.name}</h2>
                <p>{user.email}</p>
              </div>
              <div className="hm-auth-actions-stack">
                <Link className="hm-btn hm-admin-cta" to="/operations">
                  Open Operations Dashboard <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link className="hm-btn hm-admin-ghost" to="/concierge">
                  Open Multi-Guest Concierge
                </Link>
                <button
                  type="button"
                  className="hm-btn hm-admin-ghost"
                  onClick={() => logout()}
                >
                  Sign out of Admin Portal
                </button>
              </div>
            </div>
          ) : (
            <div className="hm-admin-card">
              <div className="hm-admin-card-head">
                <div className="hm-admin-kicker">
                  <Lock size={13} aria-hidden="true" />
                  <span>{isSetupMode ? "First-Run Setup" : "Duty Manager Sign In"}</span>
                </div>
                <h2>{isSetupMode ? "Claim Admin Access" : "Administrator Login"}</h2>
                <p>
                  {isSetupMode
                    ? "No administrator password is configured yet. Create the primary duty manager login to lock this portal."
                    : usesEnvPasscode
                      ? "Sign in with the configured server administrator passcode."
                      : "Enter your duty manager credentials to open the operations console."}
                </p>
              </div>

              {isAuthenticated && !isAdmin && (
                <div className="hm-admin-notice">
                  You are currently signed in as guest <strong>{user.email}</strong>. Sign in
                  with administrator credentials below to switch to the operations console.
                </div>
              )}

              {error && (
                <div className="hm-admin-error" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="hm-auth-form">
                {isSetupMode && (
                  <div className="hm-field">
                    <label htmlFor="admin-name">Administrator name</label>
                    <input
                      id="admin-name"
                      className="hm-admin-input"
                      type="text"
                      placeholder="Duty Manager"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="hm-field">
                  <label htmlFor="admin-email">
                    {usesEnvPasscode ? "Administrator email (optional)" : "Administrator email"}
                  </label>
                  <input
                    id="admin-email"
                    className="hm-admin-input"
                    type="email"
                    autoComplete="username"
                    placeholder={adminStatus.adminEmailHint || "manager@hammer.hotel"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required={!usesEnvPasscode}
                  />
                </div>

                <div className="hm-field">
                  <label htmlFor="admin-password">
                    {usesEnvPasscode ? "Administrator passcode" : "Password"}
                  </label>
                  <div className="hm-pw-wrap">
                    <input
                      id="admin-password"
                      className="hm-admin-input"
                      type={showPw ? "text" : "password"}
                      autoComplete={isSetupMode ? "new-password" : "current-password"}
                      placeholder={
                        isSetupMode ? "Choose password (8+ characters)" : "Enter admin credential"
                      }
                      minLength={isSetupMode ? 8 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="hm-pw-toggle light"
                      aria-label={showPw ? "Hide password" : "Show password"}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {isSetupMode && (
                  <div className="hm-field">
                    <label htmlFor="admin-confirm">Confirm password</label>
                    <input
                      id="admin-confirm"
                      className="hm-admin-input"
                      type={showPw ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                <button type="submit" className="hm-btn hm-admin-cta hm-auth-submit" disabled={busy}>
                  {busy
                    ? "Verifying…"
                    : isSetupMode
                      ? "Claim & Open Operations"
                      : "Sign In to Operations"}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </form>

              {isSetupMode && (
                <p className="hm-admin-footnote">
                  This one-time setup locks automatically once claimed. You can also override it
                  with <code>HAMMER_ADMIN_PASSCODE</code> in Settings → Secrets before sharing.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
