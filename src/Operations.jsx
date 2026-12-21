import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { RotateCcw, AlertTriangle, RefreshCw, CheckCircle2, ShieldAlert } from "lucide-react";
import { useAuth } from "./AuthContext";
import {
  formatMoney,
  formatSlaCountdown,
  formatTime,
  useHotelState,
} from "./useHotelState";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Task Queue" },
  { id: "approvals", label: "Approvals Gate" },
  { id: "guests", label: "Guests & Folios" },
  { id: "resources", label: "Staff, Fleet & Menu" },
  { id: "audit", label: "Audit Log" },
];

export function Operations() {
  const { user, isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const {
    data,
    loading,
    error,
    decideApproval,
    updateTask,
    retryTask,
    resetDemo,
  } = useHotelState();

  const [tab, setTab] = useState("overview");
  const [taskFilter, setTaskFilter] = useState("all");
  const [decisionNotes, setDecisionNotes] = useState({});
  const [actionError, setActionError] = useState("");

  async function runAction(fn) {
    setActionError("");
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Operation failed");
    }
  }

  if (authLoading) {
    return (
      <div className="hm-shell">
        <p className="hm-sub">Checking administrator session…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: "/operations" }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="hm-shell">
        <div className="hm-gate-card">
          <ShieldAlert size={30} color="#b9382c" aria-hidden="true" />
          <h1>Administrator Access Required</h1>
          <p>
            You are signed in as guest <strong>{user?.email}</strong>. The operations
            console, approval gates, and audit logs are restricted to hotel staff.
          </p>
          <div className="hm-gate-actions">
            <Link className="hm-btn primary" to="/admin/login" state={{ from: "/operations" }}>
              Go to Admin Login
            </Link>
            <Link className="hm-btn" to="/concierge">
              Return to My Concierge
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="hm-shell">
        <p className="hm-sub">Loading HAMMER operations console…</p>
      </div>
    );
  }

  const m = data?.metrics || {
    activeGuests: 0,
    pendingRequests: 0,
    blockedTasks: 0,
    pendingApprovals: 0,
    completionRate: 0,
    slaBreaches: 0,
    occupiedRooms: 0,
    availableRooms: 0,
  };

  const pendingApprovals = (data?.approvals || []).filter((a) => a.status === "pending");
  const filteredTasks = (data?.tasks || []).filter((t) =>
    taskFilter === "all" ? true : t.status === taskFilter,
  );
  const guestById = Object.fromEntries((data?.guests || []).map((g) => [g.id, g]));

  return (
    <div className="hm-shell">
      <div className="hm-head">
        <div>
          <span className="hm-kicker">HAMMER · Hotel Operations Control</span>
          <h1>Operations Dashboard</h1>
          <p className="hm-sub">
            Live visibility across active guests, department task ownership, SLA timers,
            blocked dependencies, supervisor escalations, and human approval gates.
          </p>
        </div>
        <div className="hm-head-actions">
          <Link className="hm-btn primary" to="/concierge">
            Open Concierge Chat
          </Link>
          <button
            type="button"
            className="hm-btn"
            onClick={() => runAction(() => resetDemo())}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div className="hm-error" role="alert">
          {error || actionError}
        </div>
      )}

      {/* KPI Strip */}
      <div className="hm-kpi-strip" aria-label="Operations summary metrics">
        <div className="hm-kpi">
          <span className="hm-kpi-label">Active Guests</span>
          <span className="hm-kpi-value">{m.activeGuests}</span>
          <span className="hm-kpi-meta">
            {m.occupiedRooms} occupied · {m.availableRooms} open
          </span>
        </div>
        <div className="hm-kpi">
          <span className="hm-kpi-label">Open Requests</span>
          <span className="hm-kpi-value">{m.pendingRequests}</span>
          <span className="hm-kpi-meta">{m.totalTasks || 0} total tasks logged</span>
        </div>
        <div className="hm-kpi">
          <span className="hm-kpi-label">Pending Approvals</span>
          <span className={`hm-kpi-value ${m.pendingApprovals > 0 ? "warn" : ""}`}>
            {m.pendingApprovals}
          </span>
          <span className="hm-kpi-meta">Human confirmation gate</span>
        </div>
        <div className="hm-kpi">
          <span className="hm-kpi-label">Blocked / SLA Alert</span>
          <span className={`hm-kpi-value ${m.blockedTasks + m.slaBreaches > 0 ? "alert" : ""}`}>
            {m.blockedTasks}
          </span>
          <span className="hm-kpi-meta">{m.slaBreaches} SLA breach(es)</span>
        </div>
        <div className="hm-kpi">
          <span className="hm-kpi-label">Completion Rate</span>
          <span className="hm-kpi-value">{m.completionRate}%</span>
          <span className="hm-kpi-meta">{m.completedTasks || 0} completed</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="hm-tabs" role="tablist" aria-label="Operations sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="hm-tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === "approvals" && pendingApprovals.length > 0
              ? ` (${pendingApprovals.length})`
              : ""}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {tab === "overview" && (
        <div className="hm-ops-grid">
          <section className="hm-section">
            <div className="hm-section-head">
              <div>
                <div className="hm-section-title">Pending Human Approvals</div>
                <span className="hm-meta-line">
                  Financial charges, waivers, room moves, and checkout settlements
                </span>
              </div>
              <button
                type="button"
                className="hm-btn sm"
                onClick={() => setTab("approvals")}
              >
                View all
              </button>
            </div>
            {pendingApprovals.length === 0 ? (
              <div className="hm-empty">
                All approval gates are clear. Trigger a request in Concierge or simulate an AC SLA breach.
              </div>
            ) : (
              pendingApprovals.map((apr) => (
                <div className="hm-approval-card" key={apr.id}>
                  <div className="hm-meta-line" style={{ justifyContent: "space-between" }}>
                    <span>
                      <span className="hm-mono">{apr.id}</span> ·{" "}
                      {guestById[apr.guestId]?.name || apr.guestId}
                    </span>
                    <span className="hm-state-text gated">{apr.type.replace("_", " ")}</span>
                  </div>
                  <div className="hm-approval-title">{apr.title}</div>
                  <p className="hm-approval-summary">{apr.summary}</p>
                  <div className="hm-meta-line">
                    <span>{apr.requestedBy}</span>
                    <span aria-hidden="true">·</span>
                    <span>{apr.financialImpact}</span>
                  </div>
                  <div className="hm-approval-actions">
                    <button
                      type="button"
                      className="hm-btn primary sm"
                      onClick={() =>
                        runAction(() => decideApproval(apr.id, "approve", decisionNotes[apr.id] || ""))
                      }
                    >
                      Approve & Execute
                    </button>
                    <button
                      type="button"
                      className="hm-btn danger sm"
                      onClick={() =>
                        runAction(() => decideApproval(apr.id, "reject", decisionNotes[apr.id] || ""))
                      }
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          <div style={{ display: "grid", gap: 20 }}>
            <section className="hm-section">
              <div className="hm-section-head">
                <div className="hm-section-title">SLA & Escalation Watch</div>
                <button
                  type="button"
                  className="hm-btn sm"
                  onClick={() => setTab("tasks")}
                >
                  Full queue
                </button>
              </div>
              <div className="hm-trace-list">
                {(data?.tasks || [])
                  .filter((t) => t.status !== "completed")
                  .slice(0, 5)
                  .map((t) => (
                    <div className="hm-trace-item" key={t.id}>
                      <div className="hm-meta-line" style={{ justifyContent: "space-between" }}>
                        <span className="hm-mono">
                          {t.id} · {t.department}
                        </span>
                        <span className={`hm-state-text ${t.status}`}>
                          {t.status.replace("_", " ")}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{t.title}</div>
                      <div className="hm-meta-line" style={{ marginTop: 4 }}>
                        <span>{t.assigneeName || "Unassigned"}</span>
                        <span aria-hidden="true">·</span>
                        <span className="hm-mono">{formatSlaCountdown(t.slaDeadline, t.status)}</span>
                      </div>
                      <div className="hm-approval-actions">
                        {t.id === "TSK-101" && t.status !== "blocked" && (
                          <button
                            type="button"
                            className="hm-btn danger sm"
                            onClick={() =>
                              runAction(() => updateTask(t.id, { simulateSlaBreach: true }))
                            }
                          >
                            <AlertTriangle size={12} aria-hidden="true" />
                            Simulate SLA Breach
                          </button>
                        )}
                        {t.status === "blocked" && (
                          <button
                            type="button"
                            className="hm-btn sm"
                            onClick={() => runAction(() => retryTask(t.id))}
                          >
                            <RefreshCw size={12} aria-hidden="true" />
                            Retry Task
                          </button>
                        )}
                        {t.status !== "completed" && t.status !== "awaiting_approval" && (
                          <button
                            type="button"
                            className="hm-btn sm"
                            onClick={() => runAction(() => updateTask(t.id, { status: "completed" }))}
                          >
                            <CheckCircle2 size={12} aria-hidden="true" />
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>

            <section className="hm-section">
              <div className="hm-section-head">
                <div className="hm-section-title">Room Inventory Snapshot</div>
              </div>
              <div className="hm-pref-list" style={{ margin: 0 }}>
                {(data?.rooms || []).map((room) => (
                  <div className="hm-pref-row" key={room.slug}>
                    <span>
                      {room.name} ({room.max} pax · {formatMoney(room.rate)})
                    </span>
                    <span className={`hm-state-text ${room.status}`}>{room.status}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Tab 2: Task Queue */}
      {tab === "tasks" && (
        <>
          <div className="hm-filter-row">
            <div className="hm-seg" role="group" aria-label="Filter tasks by status">
              {["all", "pending", "in_progress", "awaiting_approval", "blocked", "completed"].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={taskFilter === st}
                    onClick={() => setTaskFilter(st)}
                  >
                    {st === "all" ? "All" : st.replace("_", " ")}
                  </button>
                ),
              )}
            </div>
            <span className="hm-meta-line">{filteredTasks.length} task(s) shown</span>
          </div>

          <div className="hm-table-wrap">
            <table className="hm-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Guest & Dept</th>
                  <th>Owner</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th className="num">SLA</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="hm-empty">
                      No tasks match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="hm-mono" style={{ color: "var(--olive)" }}>
                          {t.id}
                          {t.dependsOn?.length > 0 && ` · depends on ${t.dependsOn.join(", ")}`}
                        </div>
                        <div style={{ fontWeight: 600, marginTop: 2 }}>{t.title}</div>
                        <div style={{ fontSize: 12, color: "var(--olive)", marginTop: 2 }}>
                          {t.details}
                        </div>
                        {t.conflictWarning && (
                          <div style={{ fontSize: 12, color: "var(--amber)", marginTop: 4 }}>
                            {t.conflictWarning}
                          </div>
                        )}
                      </td>
                      <td>
                        <div>{guestById[t.guestId]?.name || t.guestId}</div>
                        <div style={{ fontSize: 12, color: "var(--olive)" }}>{t.department}</div>
                      </td>
                      <td>
                        <select
                          aria-label={`Assign staff for ${t.id}`}
                          className="hm-select"
                          value={t.assigneeId || ""}
                          onChange={(e) =>
                            runAction(() => updateTask(t.id, { assigneeId: e.target.value }))
                          }
                        >
                          <option value="">Unassigned</option>
                          {(data?.staff || []).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.department})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`hm-state-text ${t.priority}`}>{t.priority}</span>
                      </td>
                      <td>
                        <span className={`hm-state-text ${t.status}`}>
                          {t.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="num hm-mono">
                        {formatSlaCountdown(t.slaDeadline, t.status)}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {t.status === "blocked" && (
                            <button
                              type="button"
                              className="hm-btn sm"
                              onClick={() => runAction(() => retryTask(t.id))}
                            >
                              Retry
                            </button>
                          )}
                          {t.status !== "completed" && (
                            <button
                              type="button"
                              className="hm-btn sm"
                              onClick={() =>
                                runAction(() => updateTask(t.id, { status: "completed" }))
                              }
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Tab 3: Approvals Gate */}
      {tab === "approvals" && (
        <div className="hm-check-grid">
          {(data?.approvals || []).length === 0 ? (
            <div className="hm-section hm-empty">No approval records yet.</div>
          ) : (
            (data?.approvals || []).map((apr) => (
              <section className="hm-section" key={apr.id}>
                <div className="hm-meta-line" style={{ justifyContent: "space-between" }}>
                  <span className="hm-mono">
                    {apr.id} · {formatTime(apr.createdAt)}
                  </span>
                  <span className={`hm-state-text ${apr.status}`}>{apr.status}</span>
                </div>
                <div className="hm-approval-title" style={{ fontSize: 16, marginTop: 8 }}>
                  {apr.title}
                </div>
                <p className="hm-approval-summary">{apr.summary}</p>
                <div className="hm-meta-line" style={{ marginBottom: 10 }}>
                  <span>Guest: {guestById[apr.guestId]?.name || apr.guestId}</span>
                  <span aria-hidden="true">·</span>
                  <span>By: {apr.requestedBy}</span>
                  <span aria-hidden="true">·</span>
                  <span className="hm-mono">
                    {apr.amount === 0 ? "₹0 (Comp)" : formatMoney(apr.amount)}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "var(--olive)", marginBottom: 12 }}>
                  Impact: {apr.financialImpact}
                </div>
                {apr.status === "pending" ? (
                  <>
                    <input
                      className="hm-input"
                      aria-label={`Decision note for ${apr.id}`}
                      placeholder="Optional staff decision note…"
                      value={decisionNotes[apr.id] || ""}
                      onChange={(e) =>
                        setDecisionNotes((prev) => ({ ...prev, [apr.id]: e.target.value }))
                      }
                    />
                    <div className="hm-approval-actions">
                      <button
                        type="button"
                        className="hm-btn primary sm"
                        onClick={() =>
                          runAction(() =>
                            decideApproval(apr.id, "approve", decisionNotes[apr.id] || ""),
                          )
                        }
                      >
                        Approve & Execute
                      </button>
                      <button
                        type="button"
                        className="hm-btn danger sm"
                        onClick={() =>
                          runAction(() =>
                            decideApproval(apr.id, "reject", decisionNotes[apr.id] || ""),
                          )
                        }
                      >
                        Decline
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 12, color: "var(--olive)" }}>
                    Decided by {apr.decidedBy} at {formatTime(apr.decidedAt)}
                    {apr.decisionNote ? ` · “${apr.decisionNote}”` : ""}
                  </div>
                )}
              </section>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Guests & Folios */}
      {tab === "guests" && (
        <div className="hm-check-grid">
          {(data?.guests || []).map((g) => {
            const room = data.rooms.find((r) => r.slug === g.roomSlug);
            const lines = (data.folio || []).filter((f) => f.guestId === g.id);
            const totals = data.folioTotalsByGuest?.[g.id];
            return (
              <section className="hm-section" key={g.id}>
                <div className="hm-section-head">
                  <div>
                    <div className="hm-section-title">{g.name}</div>
                    <div className="hm-meta-line">
                      <span>{room ? room.name : "No room assigned"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{g.status.replace("_", " ")}</span>
                      <span aria-hidden="true">·</span>
                      <span>Lang: {g.language.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="hm-mono" style={{ fontWeight: 600 }}>
                    {formatMoney(totals?.netBalance || 0)}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--olive)", marginBottom: 10 }}>
                  Preferences:{" "}
                  {g.preferences.length > 0
                    ? g.preferences.map((p) => `${p.key}: ${p.value}`).join(" · ")
                    : "None recorded"}
                </div>
                <div className="hm-pref-list" style={{ margin: 0 }}>
                  {lines.length === 0 ? (
                    <span style={{ fontSize: 12, color: "var(--olive)" }}>No folio entries.</span>
                  ) : (
                    lines.map((line) => (
                      <div className="hm-pref-row" key={line.id}>
                        <span>
                          {line.label}{" "}
                          <strong className={`hm-state-text ${line.status}`}>
                            ({line.status})
                          </strong>
                        </span>
                        <span className="hm-mono">{formatMoney(line.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Tab 5: Staff, Fleet & Menu */}
      {tab === "resources" && (
        <div className="hm-ops-grid">
          <div style={{ display: "grid", gap: 20 }}>
            <section className="hm-section">
              <div className="hm-section-head">
                <div className="hm-section-title">Staff Roster</div>
              </div>
              <div className="hm-pref-list" style={{ margin: 0 }}>
                {(data?.staff || []).map((s) => (
                  <div className="hm-pref-row" key={s.id}>
                    <span>
                      <strong>{s.name}</strong> · {s.department} · {s.shift}
                    </span>
                    <span className={`hm-state-text ${s.available ? "ok" : "pending"}`}>
                      {s.available ? "Available" : "Assigned"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <section className="hm-section">
              <div className="hm-section-head">
                <div className="hm-section-title">Transport Fleet</div>
              </div>
              <div className="hm-pref-list" style={{ margin: 0 }}>
                {(data?.vehicles || []).map((v) => (
                  <div className="hm-pref-row" key={v.id}>
                    <span>
                      <strong>{v.name}</strong> · {v.driver} · {v.capacity} pax ·{" "}
                      {formatMoney(v.rateToAirport)}
                    </span>
                    <span className={`hm-state-text ${v.available ? "ok" : "blocked"}`}>
                      {v.available ? "Ready" : "Unavailable"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="hm-section">
            <div className="hm-section-head">
              <div className="hm-section-title">Room-Service Menu Stock</div>
            </div>
            <div className="hm-pref-list" style={{ margin: 0 }}>
              {(data?.menu || []).map((item) => (
                <div className="hm-pref-row" key={item.id}>
                  <span>
                    <strong>{item.name}</strong> ({formatMoney(item.price)}) ·{" "}
                    {item.dietary.join(", ") || "standard"}
                    {item.lateNight ? " · Late Night" : ""}
                  </span>
                  <span className={`hm-state-text ${item.available ? "ok" : "blocked"}`}>
                    {item.available ? "In stock" : "Sold out"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab 6: Audit Log */}
      {tab === "audit" && (
        <div className="hm-table-wrap">
          <table className="hm-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Event</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {(data?.auditLog || []).map((entry) => (
                <tr key={entry.id}>
                  <td className="hm-mono">{formatTime(entry.timestamp)}</td>
                  <td style={{ fontWeight: 500 }}>{entry.actor}</td>
                  <td className="hm-mono">{entry.event}</td>
                  <td>{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
