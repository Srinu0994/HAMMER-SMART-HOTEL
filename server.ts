import express, { type Request, type Response, type NextFunction } from "express";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { genId, loadState, resetState, saveState } from "./server/hotelStore";
import { runMultiAgentChat } from "./server/orchestrator";
import {
  authenticateAdmin,
  authenticateGuest,
  destroySession,
  extractBearerToken,
  getAuthStatus,
  getSessionFromToken,
  normalizeEmail,
  registerGuestAccount,
  setupFirstAdmin,
  type PublicAuthUser,
} from "./server/authStore";
import type { HotelState } from "./server/types";
import {
  computeFolioTotals,
  computeOpsMetrics,
  findAvailableUpgradeRooms,
  nightsBetween,
  pickAvailableStaff,
  roundMoney,
} from "./server/workflow";

interface AuthedRequest extends Request {
  user?: PublicAuthUser;
  authToken?: string;
}

function buildScopedStateForGuest(state: HotelState, guestId: string) {
  const guests = state.guests.filter((g) => g.id === guestId);
  const reservations = state.reservations.filter((r) => r.guestId === guestId);
  const tasks = state.tasks.filter((t) => t.guestId === guestId);
  const approvals = state.approvals.filter((a) => a.guestId === guestId);
  const folio = state.folio.filter((f) => f.guestId === guestId);
  const messages = state.messages.filter((m) => m.guestId === guestId);
  const notifications = state.notifications.filter((n) => n.guestId === guestId);
  return {
    hotelName: state.hotelName,
    updatedAt: state.updatedAt,
    rooms: state.rooms.map((r) => ({
      ...r,
      currentGuestId: r.currentGuestId === guestId ? r.currentGuestId : undefined,
    })),
    guests,
    reservations,
    menu: state.menu,
    vehicles: state.vehicles,
    staff: [],
    tasks,
    approvals,
    folio,
    messages,
    notifications,
    auditLog: [],
    metrics: {
      activeGuests: guests.length,
      pendingRequests: tasks.filter((t) => t.status !== "completed").length,
      blockedTasks: tasks.filter((t) => t.status === "blocked").length,
      completedTasks: tasks.filter((t) => t.status === "completed").length,
      totalTasks: tasks.length,
      pendingApprovals: approvals.filter((a) => a.status === "pending").length,
      slaBreaches: 0,
      completionRate: tasks.length
        ? Math.round((tasks.filter((t) => t.status === "completed").length / tasks.length) * 100)
        : 100,
      occupiedRooms: state.rooms.filter((r) => r.status === "occupied").length,
      availableRooms: state.rooms.filter((r) => r.status === "available").length,
    },
    folioTotalsByGuest: {
      [guestId]: computeFolioTotals(folio),
    },
  };
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  const user = getSessionFromToken(token);
  if (user && token) {
    req.user = user;
    req.authToken = token;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Please sign in to access this workspace.", code: "AUTH_REQUIRED" });
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Administrator sign-in required.", code: "AUTH_REQUIRED" });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Administrator access required for this action.", code: "FORBIDDEN" });
  }
  next();
}

async function start() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "2mb" }));
  app.use(attachUser);

  // --- Auth endpoints (Guest Account & Admin Portal) ---
  app.get("/api/auth/me", (req: AuthedRequest, res) => {
    const status = getAuthStatus();
    res.json({
      user: req.user ?? null,
      ...status,
    });
  });

  app.post("/api/auth/register", (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const name = String(req.body?.name ?? "").trim();
    const password = String(req.body?.password ?? "");
    const rawLang = String(req.body?.language ?? "en");
    const language = (["en", "it", "fr", "es"].includes(rawLang) ? rawLang : "en") as
      | "en"
      | "it"
      | "fr"
      | "es";

    const state = loadState();
    // Link to an unclaimed existing guest profile with the same email, or create a fresh profile
    let guest = state.guests.find((g) => g.email.toLowerCase() === email);
    const guestId = guest ? guest.id : genId("GST");

    const result = registerGuestAccount({ name, email, password, guestId });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    if (!guest) {
      const today = new Date().toISOString().slice(0, 10);
      const checkout = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      guest = {
        id: guestId,
        name,
        email,
        language,
        roomSlug: null,
        checkIn: today,
        checkOut: checkout,
        guestsCount: 2,
        status: "arriving",
        loyaltyTier: "Guest",
        preferences: [],
      };
      state.guests.unshift(guest);
      state.messages.push({
        id: genId("MSG"),
        guestId: guest.id,
        role: "assistant",
        language,
        content: `Welcome to HAMMER, ${name}. I can coordinate rooms, airport pickups, dietary room service, housekeeping, local recommendations, and checkout in one request.`,
        timestamp: new Date().toISOString(),
      });
      state.auditLog.unshift({
        id: genId("AUD"),
        timestamp: new Date().toISOString(),
        actor: "Guest Account Service",
        event: "GUEST_REGISTERED",
        detail: `Guest account created for ${email}.`,
      });
      saveState(state);
    }

    return res.status(201).json({ user: result.user, token: result.token });
  });

  app.post("/api/auth/login", (req, res) => {
    const result = authenticateGuest(req.body?.email, req.body?.password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json({ user: result.user, token: result.token });
  });

  app.post("/api/auth/admin/setup", (req, res) => {
    const result = setupFirstAdmin({
      email: req.body?.email,
      name: req.body?.name,
      password: req.body?.password,
      confirmPassword: req.body?.confirmPassword,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const state = loadState();
    state.auditLog.unshift({
      id: genId("AUD"),
      timestamp: new Date().toISOString(),
      actor: result.user.name,
      event: "ADMIN_INITIALIZED",
      detail: `Primary administrator account claimed (${result.user.email}).`,
    });
    saveState(state);
    return res.status(201).json({ user: result.user, token: result.token, ...getAuthStatus() });
  });

  app.post("/api/auth/admin/login", (req, res) => {
    const result = authenticateAdmin(req.body?.email, req.body?.password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json({ user: result.user, token: result.token });
  });

  app.post("/api/auth/logout", (req: AuthedRequest, res) => {
    destroySession(req.authToken);
    res.json({ ok: true });
  });

  // --- Shared state & metrics (role-scoped) ---
  app.get("/api/state", requireAuth, (req: AuthedRequest, res) => {
    const state = loadState();
    if (req.user?.role === "admin") {
      return res.json({
        ...state,
        metrics: computeOpsMetrics(state),
        folioTotalsByGuest: Object.fromEntries(
          state.guests.map((g) => [
            g.id,
            computeFolioTotals(state.folio.filter((f) => f.guestId === g.id)),
          ]),
        ),
      });
    }
    const guestId = req.user?.guestId || "";
    return res.json(buildScopedStateForGuest(state, guestId));
  });

  app.post("/api/reset", requireAdmin, (_req, res) => {
    const state = resetState();
    res.json({
      ...state,
      metrics: computeOpsMetrics(state),
    });
  });

  // --- Multi-agent guest chat ---
  app.post("/api/agent/chat", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const requestedGuestId = String(req.body?.guestId || "guest-elena");
      const guestId =
        req.user?.role === "admin" ? requestedGuestId : req.user?.guestId || "";
      const message = String(req.body?.message || "").trim();
      const language = String(req.body?.language || "en");
      if (!guestId) {
        return res.status(403).json({ error: "No guest profile linked to this account." });
      }
      if (!message) {
        return res.status(400).json({ error: "Please enter a guest request." });
      }
      const result = await runMultiAgentChat({ guestId, message, language });
      if (req.user?.role === "admin") {
        return res.json({
          ...result,
          metrics: computeOpsMetrics(result.state),
        });
      }
      return res.json({
        ...result,
        state: buildScopedStateForGuest(result.state, guestId),
        metrics: buildScopedStateForGuest(result.state, guestId).metrics,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Multi-agent request failed.";
      const isKeyIssue =
        msg.includes("GEMINI_API_KEY") ||
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED");
      const isQuota = msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429");
      return res.status(isKeyIssue ? 401 : isQuota ? 429 : 500).json({
        error: msg,
        code: isKeyIssue ? "API_KEY_ISSUE" : isQuota ? "QUOTA_EXCEEDED" : "AGENT_ERROR",
      });
    }
  });

  // --- Human-in-the-loop approval gate ---
  app.post("/api/approvals/:id/decision", requireAdmin, (req: AuthedRequest, res) => {
    const state = loadState();
    const approval = state.approvals.find((a) => a.id === req.params.id);
    if (!approval) {
      return res.status(404).json({ error: "Approval request not found." });
    }
    if (approval.status !== "pending") {
      return res.status(400).json({ error: `Approval ${approval.id} is already ${approval.status}.` });
    }
    const decision = req.body?.decision === "reject" ? "rejected" : "approved";
    const note = String(req.body?.note || "").trim();
    const nowIso = new Date().toISOString();

    approval.status = decision;
    approval.decidedAt = nowIso;
    approval.decidedBy = req.user?.name || "Duty Manager";
    if (note) approval.decisionNote = note;

    const guest = state.guests.find((g) => g.id === approval.guestId);

    if (decision === "approved") {
      // Apply the gated side effect safely
      if (approval.type === "reservation_charge") {
        const resId = String(approval.payload.reservationId || "");
        const reservation = state.reservations.find((r) => r.id === resId);
        const room = state.rooms.find((r) => r.slug === approval.payload.roomSlug);
        if (reservation) reservation.status = "confirmed";
        if (room && guest) {
          room.status = "reserved";
          room.currentGuestId = guest.id;
          guest.roomSlug = room.slug;
        }
        state.folio.push({
          id: genId("FOL"),
          guestId: approval.guestId,
          category: "Room",
          label: `${room?.name ?? "Suite"} reservation (${resId})`,
          amount: approval.amount,
          timestamp: nowIso,
          status: "posted",
        });
      } else if (approval.type === "room_service_order") {
        const items = Array.isArray(approval.payload.items)
          ? (approval.payload.items as Array<{ name: string; price: number }>)
          : [];
        state.folio.push({
          id: genId("FOL"),
          guestId: approval.guestId,
          category: "Dining",
          label: `Room service: ${items.map((i) => i.name).join(", ") || "Meal order"}`,
          amount: approval.amount,
          timestamp: nowIso,
          status: "posted",
        });
      } else if (approval.type === "transport_booking") {
        const vehicle = state.vehicles.find((v) => v.id === approval.payload.vehicleId);
        if (vehicle) vehicle.available = false;
        state.folio.push({
          id: genId("FOL"),
          guestId: approval.guestId,
          category: "Transport",
          label: `${String(approval.payload.vehicleName || "Chauffeur")} transfer`,
          amount: approval.amount,
          timestamp: nowIso,
          status: "posted",
        });
      } else if (approval.type === "room_change") {
        const fromRoom = state.rooms.find((r) => r.slug === approval.payload.fromRoomSlug);
        const toRoom = state.rooms.find((r) => r.slug === approval.payload.toRoomSlug);
        if (fromRoom) {
          fromRoom.status = "maintenance";
          fromRoom.currentGuestId = undefined;
        }
        if (toRoom && guest) {
          toRoom.status = "occupied";
          toRoom.currentGuestId = guest.id;
          guest.roomSlug = toRoom.slug;
        }
      } else if (approval.type === "billing_adjustment") {
        const folioItem = state.folio.find((f) => f.id === approval.payload.folioItemId);
        if (folioItem) folioItem.status = "waived";
      } else if (approval.type === "checkout_settlement") {
        if (guest) {
          const room = state.rooms.find((r) => r.slug === guest.roomSlug);
          if (room) {
            room.status = "available";
            room.currentGuestId = undefined;
          }
          guest.status = "checked_out";
          const resv = state.reservations.find(
            (r) => r.guestId === guest.id && r.status === "confirmed",
          );
          if (resv) resv.status = "checked_out";
        }
      }

      // Advance linked tasks & unlock dependent tasks
      for (const taskId of approval.linkedTaskIds) {
        const t = state.tasks.find((x) => x.id === taskId);
        if (t) {
          t.status =
            approval.type === "room_service_order" || approval.type === "transport_booking"
              ? "in_progress"
              : "completed";
          if (t.status === "completed") t.completedAt = nowIso;
        }
      }
      for (const t of state.tasks) {
        if (
          t.status === "blocked" &&
          t.dependsOn.length > 0 &&
          t.dependsOn.every((depId) => state.tasks.find((x) => x.id === depId)?.status === "completed")
        ) {
          t.status = "pending";
        }
      }
    } else {
      for (const taskId of approval.linkedTaskIds) {
        const t = state.tasks.find((x) => x.id === taskId);
        if (t) t.status = "blocked";
      }
      if (approval.type === "reservation_charge") {
        const resv = state.reservations.find((r) => r.id === approval.payload.reservationId);
        if (resv) resv.status = "cancelled";
      }
    }

    state.notifications.unshift({
      id: genId("NTF"),
      guestId: approval.guestId,
      channel: "In-App",
      kind: decision === "approved" ? "summary" : "update",
      message: `${approval.id} ${decision}: ${approval.title}`,
      timestamp: nowIso,
    });
    state.auditLog.unshift({
      id: genId("AUD"),
      timestamp: nowIso,
      actor: approval.decidedBy || "Duty Manager",
      event: decision === "approved" ? "APPROVAL_GRANTED" : "APPROVAL_REJECTED",
      detail: `${approval.id} (${approval.title})${note ? ` — ${note}` : ""}`,
    });

    if (guest) {
      state.messages.push({
        id: genId("MSG"),
        guestId: guest.id,
        role: "system",
        language: guest.language,
        content:
          decision === "approved"
            ? `Confirmed by ${approval.decidedBy}: ${approval.title}. All linked department tasks have been updated.`
            : `Declined by ${approval.decidedBy}: ${approval.title}. The task has been paused for manual follow-up.`,
        timestamp: nowIso,
      });
    }

    saveState(state);
    return res.json({
      approval,
      state,
      metrics: computeOpsMetrics(state),
    });
  });

  // --- Task lifecycle, retry, and SLA breach escalation ---
  app.patch("/api/tasks/:id", requireAdmin, (req, res) => {
    const state = loadState();
    const task = state.tasks.find((t) => t.id === req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found." });

    const nowIso = new Date().toISOString();
    if (req.body?.status) {
      task.status = req.body.status;
      if (task.status === "completed") task.completedAt = nowIso;
    }
    if (req.body?.assigneeId) {
      const member = state.staff.find((s) => s.id === req.body.assigneeId);
      if (member) {
        task.assigneeId = member.id;
        task.assigneeName = member.name;
      }
    }
    if (req.body?.simulateSlaBreach) {
      task.slaDeadline = new Date(Date.now() - 5 * 60000).toISOString();
      task.status = "blocked";
      task.lastError = "SLA target exceeded without resolution.";

      // Automatic Supervisor escalation for Scenario 2!
      const guest = state.guests.find((g) => g.id === task.guestId);
      if (guest && task.department === "Maintenance") {
        const upgrades = findAvailableUpgradeRooms(
          state.rooms,
          guest.roomSlug,
          guest.guestsCount,
        );
        const targetRoom = upgrades[0];
        const existingApr = state.approvals.find(
          (a) => a.status === "pending" && a.type === "room_change" && a.guestId === guest.id,
        );
        if (targetRoom && !existingApr) {
          const currentRoom = state.rooms.find((r) => r.slug === guest.roomSlug);
          const diff = Math.max(0, targetRoom.rate - (currentRoom?.rate ?? 0));
          const aprId = genId("APR");
          state.approvals.unshift({
            id: aprId,
            guestId: guest.id,
            type: "room_change",
            title: `Approve room change → ${targetRoom.name}`,
            summary: `Supervisor escalated ${task.id} after SLA breach. Moving ${guest.name} from ${currentRoom?.name ?? "current room"} to ${targetRoom.name} with complimentary ₹${diff.toLocaleString("en-IN")}/night upgrade.`,
            requestedBy: "Supervisor Orchestrator",
            amount: 0,
            currency: "INR",
            financialImpact: `Moves guest to ${targetRoom.name}; ₹${diff.toLocaleString("en-IN")}/night rate difference absorbed.`,
            status: "pending",
            createdAt: nowIso,
            linkedTaskIds: [task.id],
            payload: {
              fromRoomSlug: guest.roomSlug,
              toRoomSlug: targetRoom.slug,
              compUpgrade: true,
            },
          });
          state.notifications.unshift({
            id: genId("NTF"),
            guestId: guest.id,
            channel: "Desk",
            kind: "escalation",
            message: `SLA breached on ${task.id}. Supervisor proposed moving ${guest.name} to ${targetRoom.name} (${aprId}).`,
            timestamp: nowIso,
          });
          state.auditLog.unshift({
            id: genId("AUD"),
            timestamp: nowIso,
            actor: "Supervisor Orchestrator",
            event: "SLA_BREACH_ESCALATED",
            detail: `${task.id} breached SLA; room change proposal ${aprId} created for ${targetRoom.name}.`,
          });
          state.messages.push({
            id: genId("MSG"),
            guestId: guest.id,
            role: "assistant",
            language: guest.language,
            content: `Update on ${task.id}: Maintenance has exceeded its target resolution time. I checked live inventory and proposed a complimentary move to ${targetRoom.name} (Approval Gate ${aprId}) for staff sign-off.`,
            timestamp: nowIso,
            approvalIds: [aprId],
            taskIds: [task.id],
          });
        }
      }
    }

    // Unlock downstream dependent tasks if completed
    if (task.status === "completed") {
      for (const downstream of state.tasks) {
        if (
          downstream.status === "blocked" &&
          downstream.dependsOn.includes(task.id) &&
          downstream.dependsOn.every(
            (id) => state.tasks.find((t) => t.id === id)?.status === "completed",
          )
        ) {
          downstream.status = "pending";
        }
      }
      state.auditLog.unshift({
        id: genId("AUD"),
        timestamp: nowIso,
        actor: task.assigneeName || task.department,
        event: "TASK_COMPLETED",
        detail: `${task.id} (${task.title}) marked complete.`,
      });
    }

    saveState(state);
    res.json({ task, state, metrics: computeOpsMetrics(state) });
  });

  app.post("/api/tasks/:id/retry", requireAdmin, (req, res) => {
    const state = loadState();
    const task = state.tasks.find((t) => t.id === req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found." });
    task.retryCount += 1;
    task.lastError = undefined;
    task.status = "in_progress";
    task.slaDeadline = new Date(Date.now() + task.slaMinutes * 60000).toISOString();
    state.auditLog.unshift({
      id: genId("AUD"),
      timestamp: new Date().toISOString(),
      actor: "Supervisor Orchestrator",
      event: "TASK_RETRIED",
      detail: `${task.id} retried (attempt #${task.retryCount}).`,
    });
    saveState(state);
    res.json({ task, state, metrics: computeOpsMetrics(state) });
  });

  // --- Guest preferences (consent-gated) ---
  app.post("/api/guests/:id/preferences", requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.role !== "admin" && req.user?.guestId !== req.params.id) {
      return res.status(403).json({ error: "You can only update preferences for your own guest profile." });
    }
    const state = loadState();
    const guest = state.guests.find((g) => g.id === req.params.id);
    if (!guest) return res.status(404).json({ error: "Guest not found." });
    const key = String(req.body?.key || "").trim();
    const value = String(req.body?.value || "").trim();
    const consented = Boolean(req.body?.consented);
    if (!key || !value) {
      return res.status(400).json({ error: "Preference key and value are required." });
    }
    if (!consented) {
      return res.status(400).json({ error: "Guest consent is required to store preferences." });
    }
    const existing = guest.preferences.find(
      (p) => p.key.toLowerCase() === key.toLowerCase(),
    );
    const nowIso = new Date().toISOString();
    if (existing) {
      existing.value = value;
      existing.consented = true;
      existing.updatedAt = nowIso;
    } else {
      guest.preferences.push({ key, value, consented: true, updatedAt: nowIso });
    }
    saveState(state);
    if (req.user?.role === "admin") {
      return res.json({ guest, state });
    }
    return res.json({ guest, state: buildScopedStateForGuest(state, guest.id) });
  });

  // --- Direct booking page integration ---
  app.post("/api/rooms/reserve", (req, res) => {
    const state = loadState();
    const roomSlug = String(req.body?.roomSlug || "limone");
    const checkIn = String(req.body?.checkIn || new Date().toISOString().slice(0, 10));
    const checkOut = String(req.body?.checkOut || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    const name = String(req.body?.name || "New Guest").trim();
    const email = String(req.body?.email || "guest@example.com").trim();
    const guestsCount = Number(req.body?.guestsCount) || 2;
    const room = state.rooms.find((r) => r.slug === roomSlug) ?? state.rooms[0];
    const nights = nightsBetween(checkIn, checkOut);
    const totalAmount = roundMoney(Number(req.body?.totalAmount) || room.rate * nights);

    const nowIso = new Date().toISOString();
    let guest = state.guests.find((g) => g.email.toLowerCase() === email.toLowerCase());
    if (!guest) {
      guest = {
        id: genId("GST"),
        name,
        email,
        language: "en",
        roomSlug: null,
        checkIn,
        checkOut,
        guestsCount,
        status: "arriving",
        loyaltyTier: "Guest",
        preferences: [],
      };
      state.guests.unshift(guest);
    }

    const resId = genId("RES");
    const taskId = genId("TSK");
    const aprId = genId("APR");
    state.reservations.unshift({
      id: resId,
      guestId: guest.id,
      roomSlug: room.slug,
      checkIn,
      checkOut,
      guestsCount,
      nightlyRate: room.rate,
      totalAmount,
      status: "proposed",
      createdAt: nowIso,
    });
    state.tasks.unshift({
      id: taskId,
      guestId: guest.id,
      department: "Reservations",
      agent: "Reservation Agent",
      title: `Approve web booking: ${room.name} (${name})`,
      details: `${checkIn} → ${checkOut}, ${guestsCount} guest(s), ₹${totalAmount.toLocaleString("en-IN")}.`,
      priority: "high",
      status: "awaiting_approval",
      assigneeId: pickAvailableStaff(state.staff, "Reservations")?.id ?? null,
      assigneeName: pickAvailableStaff(state.staff, "Reservations")?.name ?? "Front Desk",
      dependsOn: [],
      approvalId: aprId,
      slaMinutes: 20,
      createdAt: nowIso,
      slaDeadline: new Date(Date.now() + 20 * 60000).toISOString(),
      retryCount: 0,
    });
    state.approvals.unshift({
      id: aprId,
      guestId: guest.id,
      type: "reservation_charge",
      title: `Confirm ${room.name} web booking (₹${totalAmount.toLocaleString("en-IN")})`,
      summary: `${name} (${email}) requested ${room.name} for ${nights} night(s).`,
      requestedBy: "Reservation Agent",
      amount: totalAmount,
      currency: "INR",
      financialImpact: `Authorizes ₹${totalAmount.toLocaleString("en-IN")} reservation charge.`,
      status: "pending",
      createdAt: nowIso,
      linkedTaskIds: [taskId],
      payload: { reservationId: resId, roomSlug: room.slug, totalAmount },
    });
    state.auditLog.unshift({
      id: genId("AUD"),
      timestamp: nowIso,
      actor: "Reservation Agent",
      event: "WEB_BOOKING_STAGED",
      detail: `${resId} for ${name} queued for approval (${aprId}).`,
    });
    saveState(state);
    res.json({ reservationId: resId, approvalId: aprId, taskId, guestId: guest.id });
  });

  // Mount Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HAMMER server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start HAMMER server:", err);
  process.exit(1);
});
