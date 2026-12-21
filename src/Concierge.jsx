import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Mic, MicOff, Send, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { useAuth } from "./AuthContext";
import {
  formatMoney,
  formatSlaCountdown,
  formatTime,
  useHotelState,
} from "./useHotelState";

const SCENARIOS = [
  {
    id: "s1",
    guestId: "guest-elena",
    title: "Scenario 1 · Late arrival",
    subtitle: "Room + Genoa airport pickup + vegetarian late-night meal.",
    prompt:
      "I'm arriving late tonight on flight LH-284 at Genoa Airport at 23:20 with one companion. Can you find us an available sea-view room for 3 nights, arrange airport pickup, and prepare a vegetarian late-night meal? Please remember I prefer vegetarian food and feather-free pillows.",
  },
  {
    id: "s2",
    guestId: "guest-marco",
    title: "Scenario 2 · AC issue & move",
    subtitle: "Urgent maintenance ticket & supervisor room-change proposal.",
    prompt:
      "The air conditioning in Onda Room is still blowing warm air and I can't sleep. Please check on the urgent maintenance ticket, and if it cannot be resolved within the SLA window, please propose a complimentary room change for staff approval.",
  },
  {
    id: "s3",
    guestId: "guest-priya",
    title: "Scenario 3 · Checkout & minibar",
    subtitle: "Itemized folio review, disputed ₹3,780 charge & settlement gate.",
    prompt:
      "I would like to check out of Solare Suite today, but I noticed a ₹3,780 minibar charge that I did not consume. Can you review my itemized folio, investigate the charge, propose a waiver if verified, and stage checkout approval?",
  },
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "it", label: "Italiano" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
];

export function Concierge() {
  const { user, isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const {
    data,
    loading,
    error: loadError,
    sendChat,
    decideApproval,
    savePreference,
    resetDemo,
  } = useHotelState();

  const [guestId, setGuestId] = useState(user?.guestId || "guest-elena");
  const [language, setLanguage] = useState("en");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [listening, setListening] = useState(false);
  const [prefKey, setPrefKey] = useState("");
  const [prefValue, setPrefValue] = useState("");
  const [prefConsent, setPrefConsent] = useState(true);
  const [prefMsg, setPrefMsg] = useState("");

  const logEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const activeGuestId = isAdmin ? guestId : user?.guestId || guestId;
  const guest = data?.guests?.find((g) => g.id === activeGuestId) || data?.guests?.[0];
  const messages = (data?.messages || []).filter((m) => m.guestId === guest?.id);
  const guestTasks = (data?.tasks || []).filter((t) => t.guestId === guest?.id);
  const guestApprovals = (data?.approvals || []).filter(
    (a) => a.guestId === guest?.id && a.status === "pending",
  );
  const guestFolio = (data?.folio || []).filter((f) => f.guestId === guest?.id);
  const folioTotals = guest ? data?.folioTotalsByGuest?.[guest.id] : null;
  const lastAssistantWithTrace = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.trace?.length);

  useEffect(() => {
    if (!isAdmin && user?.guestId) {
      setGuestId(user.guestId);
    }
  }, [isAdmin, user?.guestId]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  function speakText(text) {
    if (!ttsEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang =
      language === "it" ? "it-IT" : language === "fr" ? "fr-FR" : language === "es" ? "es-ES" : "en-US";
    window.speechSynthesis.speak(utter);
  }

  function toggleVoiceInput() {
    const SpeechRec =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      setChatError("Voice dictation is not supported in this browser. Type your request below.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setChatError("");
    const rec = new SpeechRec();
    rec.lang =
      language === "it" ? "it-IT" : language === "fr" ? "fr-FR" : language === "es" ? "es-ES" : "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function handleSend(textOverride, targetGuestId) {
    const msg = (textOverride ?? draft).trim();
    const activeId = targetGuestId ?? guest?.id;
    if (!msg || !activeId || busy) return;
    setChatError("");
    setBusy(true);
    if (!textOverride) setDraft("");
    try {
      const result = await sendChat({ guestId: activeId, message: msg, language });
      if (result.reply) speakText(result.reply);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Could not reach the concierge agent.");
    } finally {
      setBusy(false);
    }
  }

  async function runScenario(scenario) {
    setGuestId(scenario.guestId);
    setDraft(scenario.prompt);
    await handleSend(scenario.prompt, scenario.guestId);
  }

  async function handleAddPref(e) {
    e.preventDefault();
    if (!guest) return;
    setPrefMsg("");
    try {
      await savePreference(guest.id, prefKey, prefValue, prefConsent);
      setPrefKey("");
      setPrefValue("");
      setPrefMsg("Preference saved with consent.");
    } catch (err) {
      setPrefMsg(err instanceof Error ? err.message : "Could not save preference.");
    }
  }

  if (authLoading) {
    return (
      <div className="hm-shell">
        <p className="hm-sub">Checking account session…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: "/concierge" }} replace />;
  }

  if (loading && !data) {
    return (
      <div className="hm-shell">
        <p className="hm-sub">Loading HAMMER guest experience workspace…</p>
      </div>
    );
  }

  return (
    <div className="hm-shell">
      <div className="hm-head">
        <div>
          <span className="hm-kicker">
            HAMMER · {isAdmin ? "Multi-Agent Guest Experience (Admin)" : "Personal Guest Concierge"}
          </span>
          <h1>Autonomous Concierge</h1>
          <p className="hm-sub">
            {isAdmin
              ? "Submit natural-language or voice requests across any active guest profile. Specialized agents coordinate rooms, dining, transport, housekeeping, maintenance, and billing with approval gates."
              : `Welcome, ${user?.name || "Guest"}. Request room service, airport transfers, housekeeping, local recommendations, or checkout details below.`}
          </p>
        </div>
        {isAdmin && (
          <div className="hm-head-actions">
            <Link className="hm-btn primary" to="/operations">
              Operations Dashboard
              {data?.metrics?.pendingApprovals > 0 && ` (${data.metrics.pendingApprovals})`}
            </Link>
            <button
              type="button"
              className="hm-btn"
              onClick={() => resetDemo()}
              aria-label="Reset demo data"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset Demo
            </button>
          </div>
        )}
      </div>

      {loadError && <div className="hm-error" role="alert">{loadError}</div>}

      {isAdmin && (
        <div className="hm-scenarios" aria-label="Practical demonstration scenarios">
          {SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="hm-scenario-btn"
              disabled={busy}
              onClick={() => runScenario(sc)}
            >
              <strong>{sc.title}</strong>
              <span>{sc.subtitle}</span>
            </button>
          ))}
        </div>
      )}

      <div className="hm-concierge-grid">
        {/* Left rail: Active guest context, preferences, folio */}
        <aside className="hm-section" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)" }}>
            <div className="hm-section-title" style={{ fontSize: 15 }}>
              {isAdmin ? "Active Guests" : "Your Profile"}
            </div>
            <div className="hm-meta-line">
              <span>{data?.guests?.length || 0} profile{data?.guests?.length === 1 ? "" : "s"}</span>
              <span aria-hidden="true">·</span>
              <span>{isAdmin ? "Select context" : "Private stay"}</span>
            </div>
          </div>
          <div>
            {(data?.guests || []).map((g) => {
              const room = data.rooms.find((r) => r.slug === g.roomSlug);
              return (
                <button
                  key={g.id}
                  type="button"
                  className="hm-guest-btn"
                  aria-pressed={guest?.id === g.id}
                  onClick={() => {
                    if (isAdmin) setGuestId(g.id);
                    setLanguage(g.language || "en");
                    setChatError("");
                  }}
                >
                  <span className="hm-guest-name">{g.name}</span>
                  <span className="hm-guest-sub">
                    {room ? room.name : "Unassigned"} · {g.status.replace("_", " ")}
                  </span>
                </button>
              );
            })}
          </div>

          {guest && (
            <div style={{ padding: 16, borderTop: "1px solid var(--line)" }}>
              <div className="hm-section-title" style={{ fontSize: 14 }}>Stay Context</div>
              <div className="hm-meta-line" style={{ marginTop: 6 }}>
                <span>{guest.checkIn} → {guest.checkOut}</span>
                <span aria-hidden="true">·</span>
                <span>{guest.guestsCount} guest{guest.guestsCount > 1 ? "s" : ""}</span>
              </div>
              {guest.arrivalNote && (
                <p style={{ fontSize: 12, color: "var(--olive)", margin: "8px 0 0" }}>
                  {guest.arrivalNote}
                </p>
              )}

              <div className="hm-section-title" style={{ fontSize: 14, marginTop: 18 }}>
                Consented Preferences
              </div>
              <div className="hm-pref-list">
                {guest.preferences.length === 0 ? (
                  <span style={{ fontSize: 12, color: "var(--olive)" }}>
                    No stored preferences yet.
                  </span>
                ) : (
                  guest.preferences.map((p) => (
                    <div className="hm-pref-row" key={p.key}>
                      <span>{p.key}</span>
                      <span>{p.value}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddPref}>
                <div style={{ display: "grid", gap: 6 }}>
                  <input
                    className="hm-input"
                    aria-label="Preference category"
                    placeholder="Category (e.g. Diet)"
                    value={prefKey}
                    onChange={(e) => setPrefKey(e.target.value)}
                    required
                  />
                  <input
                    className="hm-input"
                    aria-label="Preference value"
                    placeholder="Value (e.g. Vegan)"
                    value={prefValue}
                    onChange={(e) => setPrefValue(e.target.value)}
                    required
                  />
                </div>
                <label className="hm-consent-label">
                  <input
                    type="checkbox"
                    checked={prefConsent}
                    onChange={(e) => setPrefConsent(e.target.checked)}
                  />
                  Guest consents to saving
                </label>
                <button type="submit" className="hm-btn sm" style={{ width: "100%" }}>
                  Save preference
                </button>
                {prefMsg && (
                  <div style={{ fontSize: 12, color: "var(--olive)", marginTop: 6 }}>
                    {prefMsg}
                  </div>
                )}
              </form>

              <div className="hm-section-title" style={{ fontSize: 14, marginTop: 20 }}>
                Itemized Folio
              </div>
              <div className="hm-pref-list">
                {guestFolio.length === 0 ? (
                  <span style={{ fontSize: 12, color: "var(--olive)" }}>
                    No charges posted yet.
                  </span>
                ) : (
                  guestFolio.map((line) => (
                    <div className="hm-pref-row" key={line.id}>
                      <span>
                        {line.label}
                        {line.status !== "posted" && ` (${line.status})`}
                      </span>
                      <span className="hm-mono">{formatMoney(line.amount)}</span>
                    </div>
                  ))
                )}
                {folioTotals && (
                  <div className="hm-pref-row" style={{ borderBottom: "none", fontWeight: 600 }}>
                    <span>Net Balance</span>
                    <span className="hm-mono">{formatMoney(folioTotals.netBalance)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Center: Natural-language multi-agent chat */}
        <section className="hm-chat-panel" aria-label="Guest conversation">
          <div className="hm-chat-toolbar">
            <div>
              <strong style={{ fontSize: 14 }}>{guest?.name || "Guest"}</strong>
              <span style={{ fontSize: 12, color: "var(--olive)", marginLeft: 8 }}>
                {guest?.loyaltyTier} · Supervisor Orchestrator
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <select
                aria-label="Conversation language"
                className="hm-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="hm-btn sm"
                aria-label={ttsEnabled ? "Disable read-aloud" : "Enable read-aloud"}
                aria-pressed={ttsEnabled}
                onClick={() => setTtsEnabled((v) => !v)}
              >
                {ttsEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                {ttsEnabled ? "Voice On" : "Voice Off"}
              </button>
            </div>
          </div>

          <div className="hm-chat-log" role="log" aria-live="polite">
            {messages.length === 0 ? (
              <div className="hm-empty">
                Send a message or trigger one of the three demonstration scenarios above to coordinate departments.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`hm-msg ${m.role}`}>
                  {m.role !== "system" && (
                    <div className="hm-msg-meta">
                      <span>
                        {m.role === "guest" ? guest?.name : "HAMMER Orchestrator"}
                      </span>
                      <span className="hm-mono">{formatTime(m.timestamp)}</span>
                    </div>
                  )}
                  <p>{m.content}</p>
                  {m.trace && m.trace.length > 0 && (
                    <div className="hm-msg-trace">
                      {m.trace.map((step) => (
                        <div key={step.id}>
                          <strong>{step.agent}:</strong> {step.action} ({step.status})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {busy && (
              <div className="hm-msg assistant">
                <div className="hm-msg-meta">
                  <span>HAMMER Orchestrator</span>
                </div>
                <p>Coordinating specialized agents and checking live inventory…</p>
              </div>
            )}
            <div ref={logEndRef} />
          </div>

          {chatError && (
            <div className="hm-error" role="alert">
              {chatError}
            </div>
          )}

          <form
            className="hm-composer"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <textarea
              aria-label="Guest request message"
              placeholder="Ask for a room, airport pickup, dietary meal, AC repair, local recommendation, or checkout…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={busy}
            />
            <button
              type="button"
              className="hm-btn"
              aria-label={listening ? "Stop voice dictation" : "Start voice dictation"}
              aria-pressed={listening}
              onClick={toggleVoiceInput}
            >
              {listening ? <MicOff size={15} /> : <Mic size={15} />}
            </button>
            <button
              type="submit"
              className="hm-btn primary"
              disabled={busy || !draft.trim()}
            >
              <Send size={14} aria-hidden="true" />
              {busy ? "Routing…" : "Send"}
            </button>
          </form>
        </section>

        {/* Right rail: Approval gates, trace & guest task tracker */}
        <aside className="hm-concierge-right" style={{ display: "grid", gap: 16 }}>
          <section className="hm-section">
            <div className="hm-section-head">
              <div>
                <div className="hm-section-title" style={{ fontSize: 15 }}>
                  Approval Gates
                </div>
                <span className="hm-meta-line">
                  Financial & irreversible actions require confirmation
                </span>
              </div>
            </div>
            {guestApprovals.length === 0 ? (
              <p className="hm-sub" style={{ margin: 0 }}>
                No pending approvals for {guest?.name}.
              </p>
            ) : (
              guestApprovals.map((apr) => (
                <div className="hm-approval-card" key={apr.id}>
                  <div className="hm-meta-line">
                    <span className="hm-mono">{apr.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="hm-state-text gated">Awaiting Approval</span>
                  </div>
                  <div className="hm-approval-title">{apr.title}</div>
                  <p className="hm-approval-summary">{apr.summary}</p>
                  <div className="hm-meta-line">
                    <span>{apr.requestedBy}</span>
                    <span aria-hidden="true">·</span>
                    <span className="hm-mono">
                      {apr.amount === 0 ? "₹0 (Comp)" : formatMoney(apr.amount)}
                    </span>
                  </div>
                  {isAdmin ? (
                    <div className="hm-approval-actions">
                      <button
                        type="button"
                        className="hm-btn primary sm"
                        onClick={() => decideApproval(apr.id, "approve", "Approved from Concierge view")}
                      >
                        Approve & Execute
                      </button>
                      <button
                        type="button"
                        className="hm-btn danger sm"
                        onClick={() => decideApproval(apr.id, "reject", "Declined from Concierge view")}
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <div className="hm-meta-line" style={{ marginTop: 8 }}>
                      <span>Pending review by the HAMMER duty manager.</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          <section className="hm-section">
            <div className="hm-section-head">
              <div className="hm-section-title" style={{ fontSize: 15 }}>
                Agent Workflow Trace
              </div>
            </div>
            {!lastAssistantWithTrace ? (
              <p className="hm-sub" style={{ margin: 0 }}>
                Send a request to inspect multi-agent orchestration steps.
              </p>
            ) : (
              <div className="hm-trace-list">
                {lastAssistantWithTrace.trace.map((step) => (
                  <div className="hm-trace-item" key={step.id}>
                    <div className="hm-meta-line" style={{ justifyContent: "space-between" }}>
                      <span className="hm-trace-agent">{step.agent}</span>
                      <span className={`hm-state-text ${step.status}`}>{step.status}</span>
                    </div>
                    <div className="hm-trace-detail">
                      <strong>{step.action}:</strong> {step.detail}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="hm-section">
            <div className="hm-section-head">
              <div className="hm-section-title" style={{ fontSize: 15 }}>
                Guest Tasks ({guestTasks.length})
              </div>
              {isAdmin && (
                <Link to="/operations" style={{ fontSize: 12, textDecoration: "underline" }}>
                  Open board
                </Link>
              )}
            </div>
            {guestTasks.length === 0 ? (
              <p className="hm-sub" style={{ margin: 0 }}>
                No department tasks logged for this guest.
              </p>
            ) : (
              <div className="hm-trace-list">
                {guestTasks.map((t) => (
                  <div className="hm-trace-item" key={t.id}>
                    <div className="hm-meta-line" style={{ justifyContent: "space-between" }}>
                      <span className="hm-mono">{t.id} · {t.department}</span>
                      <span className={`hm-state-text ${t.status}`}>
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 500, marginTop: 4 }}>{t.title}</div>
                    <div className="hm-meta-line" style={{ marginTop: 3 }}>
                      <span>{t.assigneeName || "Unassigned"}</span>
                      <span aria-hidden="true">·</span>
                      <span className="hm-mono">{formatSlaCountdown(t.slaDeadline, t.status)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
