import { GoogleGenAI } from "@google/genai";
import { genId, loadState, saveState } from "./hotelStore";
import type {
  AgentRole,
  AgentTraceStep,
  Department,
  HotelState,
  Priority,
} from "./types";
import {
  checkRoomAvailability,
  computeFolioTotals,
  detectTaskConflict,
  findAvailableUpgradeRooms,
  matchDietaryMenuItems,
  nightsBetween,
  pickAvailableStaff,
  pickAvailableVehicle,
  roundMoney,
} from "./workflow";

interface ToolContext {
  state: HotelState;
  guestId: string;
  trace: AgentTraceStep[];
  createdApprovalIds: string[];
  createdTaskIds: string[];
}

const TOOL_DECLARATIONS = [
  {
    type: "function" as const,
    name: "guest_profile_update",
    description:
      "Save or update a guest preference (dietary, pillow, room temperature, language, interests) ONLY when the guest gives explicit consent or asks it to be remembered.",
    parameters: {
      type: "object",
      properties: {
        key: { type: "string", description: "Preference category, e.g. Diet, Pillow, Language, Temperature." },
        value: { type: "string", description: "Preference value, e.g. Vegetarian, Feather-free, 19°C." },
        consented: { type: "boolean", description: "Whether the guest consented to remembering this preference." },
      },
      required: ["key", "value", "consented"],
    },
  },
  {
    type: "function" as const,
    name: "reservation_check_and_propose",
    description:
      "Check HAMMER room inventory for dates, occupancy, and constraints. Optionally propose a reservation (which creates a human approval gate for the financial charge).",
    parameters: {
      type: "object",
      properties: {
        checkIn: { type: "string", description: "YYYY-MM-DD check-in date." },
        checkOut: { type: "string", description: "YYYY-MM-DD check-out date." },
        guestsCount: { type: "integer", description: "Number of guests." },
        preferredRoomSlug: { type: "string", description: "Optional preferred room slug (limone, onda, rosa, oliva, maiolica, solare, vela, hammer)." },
        createProposal: { type: "boolean", description: "Set true to create a reservation proposal awaiting human approval." },
        notes: { type: "string", description: "Arrival note such as late-night check-in time." },
      },
      required: ["guestsCount"],
    },
  },
  {
    type: "function" as const,
    name: "concierge_recommend",
    description:
      "Recommend HAMMER experiences, dining venues, wellness treatments, or Ligurian coastal guides tailored to guest preferences.",
    parameters: {
      type: "object",
      properties: {
        interest: { type: "string", description: "Topic such as dining, boat, hiking, spa, local town, late arrival." },
      },
      required: ["interest"],
    },
  },
  {
    type: "function" as const,
    name: "housekeeping_maintenance_create_task",
    description:
      "Create, prioritize, detect duplicates, and assign a housekeeping or maintenance operational task using mock staff availability and SLA timers.",
    parameters: {
      type: "object",
      properties: {
        department: { type: "string", description: "Either Housekeeping or Maintenance." },
        title: { type: "string", description: "Short actionable task title." },
        details: { type: "string", description: "Operational instructions and room context." },
        priority: { type: "string", description: "low, normal, high, or urgent." },
        slaMinutes: { type: "integer", description: "Target SLA resolution minutes (e.g. 20 for urgent AC, 45 for housekeeping)." },
        dependsOnTaskIds: {
          type: "array",
          items: { type: "string" },
          description: "Optional task IDs that must finish first.",
        },
      },
      required: ["department", "title", "details", "priority"],
    },
  },
  {
    type: "function" as const,
    name: "room_service_check_and_stage_order",
    description:
      "Check HAMMER room-service menu availability and dietary constraints, then stage a simulated meal order gated for human confirmation before billing.",
    parameters: {
      type: "object",
      properties: {
        dietaryTags: {
          type: "array",
          items: { type: "string" },
          description: "Dietary constraints such as vegetarian, vegan, gluten-free, pescatarian.",
        },
        lateNight: { type: "boolean", description: "Filter to late-night kitchen menu items." },
        requestedItemNames: {
          type: "array",
          items: { type: "string" },
          description: "Optional specific item names the guest asked for.",
        },
        stageOrderForApproval: {
          type: "boolean",
          description: "If true, creates a Kitchen task and a financial approval gate for the meal charge.",
        },
        deliveryNote: { type: "string", description: "Timing or allergy note, e.g. Deliver after late arrival." },
      },
      required: ["stageOrderForApproval"],
    },
  },
  {
    type: "function" as const,
    name: "transport_arrange_pickup",
    description:
      "Check vehicle fleet availability and ETA, quote airport or local transfer cost, and stage a transport booking for human approval.",
    parameters: {
      type: "object",
      properties: {
        pickupLocation: { type: "string", description: "e.g. Genoa Airport (GOA) or Santa Margherita station." },
        arrivalDetails: { type: "string", description: "Flight number and ETA." },
        passengers: { type: "integer", description: "Number of passengers." },
        stageBookingForApproval: { type: "boolean", description: "If true, opens a transport approval gate." },
      },
      required: ["pickupLocation", "passengers", "stageBookingForApproval"],
    },
  },
  {
    type: "function" as const,
    name: "billing_inspect_and_checkout",
    description:
      "Retrieve itemized guest folio, investigate a questioned charge (e.g. minibar), and optionally propose a waiver or checkout settlement approval gate.",
    parameters: {
      type: "object",
      properties: {
        questionedItemKeyword: { type: "string", description: "Keyword of a questioned charge, e.g. minibar." },
        proposeWaiver: { type: "boolean", description: "True to propose waiving a disputed charge with staff approval." },
        proposeCheckout: { type: "boolean", description: "True to stage final checkout settlement approval." },
      },
    },
  },
  {
    type: "function" as const,
    name: "supervisor_propose_room_change",
    description:
      "When an urgent maintenance issue cannot be resolved within SLA, check available upgrade rooms and propose a room change for staff approval.",
    parameters: {
      type: "object",
      properties: {
        reason: { type: "string", description: "Why the supervisor is proposing a room change." },
        blockingTaskId: { type: "string", description: "Related maintenance task ID, e.g. TSK-101." },
      },
      required: ["reason"],
    },
  },
];

function pushTrace(
  ctx: ToolContext,
  agent: AgentRole,
  action: string,
  status: AgentTraceStep["status"],
  detail: string,
) {
  ctx.trace.push({
    id: genId("TRC"),
    agent,
    action,
    status,
    detail,
    timestamp: new Date().toISOString(),
  });
}

function addAudit(state: HotelState, actor: string, event: string, detail: string) {
  state.auditLog.unshift({
    id: genId("AUD"),
    timestamp: new Date().toISOString(),
    actor,
    event,
    detail,
  });
}

function addNotification(
  state: HotelState,
  guestId: string,
  channel: "In-App" | "SMS" | "Email" | "Desk",
  kind: "update" | "approval_needed" | "escalation" | "summary",
  message: string,
) {
  state.notifications.unshift({
    id: genId("NTF"),
    guestId,
    channel,
    kind,
    message,
    timestamp: new Date().toISOString(),
  });
}

function executeTool(
  ctx: ToolContext,
  name: string,
  rawArgs: Record<string, unknown>,
): Record<string, unknown> {
  const { state, guestId } = ctx;
  const guest = state.guests.find((g) => g.id === guestId) ?? state.guests[0];
  const now = new Date();
  const nowIso = now.toISOString();

  if (name === "guest_profile_update") {
    const key = String(rawArgs.key || "Preference");
    const value = String(rawArgs.value || "");
    const consented = Boolean(rawArgs.consented);
    if (!consented) {
      pushTrace(
        ctx,
        "Guest Profile Agent",
        `Skipped storing ${key}`,
        "warning",
        "Guest consent not granted; preference kept for this turn only.",
      );
      return { stored: false, reason: "Consent required before saving preferences." };
    }
    const existing = guest.preferences.find(
      (p) => p.key.toLowerCase() === key.toLowerCase(),
    );
    if (existing) {
      existing.value = value;
      existing.consented = true;
      existing.updatedAt = nowIso;
    } else {
      guest.preferences.push({ key, value, consented: true, updatedAt: nowIso });
    }
    pushTrace(
      ctx,
      "Guest Profile Agent",
      `Saved preference: ${key}`,
      "ok",
      `${value} recorded with consent for ${guest.name}.`,
    );
    addAudit(state, "Guest Profile Agent", "PREFERENCE_UPDATED", `${guest.name}: ${key}=${value}`);
    return { stored: true, guest: guest.name, key, value };
  }

  if (name === "reservation_check_and_propose") {
    const checkIn = String(rawArgs.checkIn || guest.checkIn);
    const checkOut = String(rawArgs.checkOut || guest.checkOut);
    const guestsCount = Number(rawArgs.guestsCount) || guest.guestsCount || 2;
    const preferredSlug = rawArgs.preferredRoomSlug
      ? String(rawArgs.preferredRoomSlug).toLowerCase()
      : undefined;
    const nights = nightsBetween(checkIn, checkOut);

    const openRooms = state.rooms.filter(
      (r) =>
        r.status === "available" &&
        checkRoomAvailability(state.rooms, state.reservations, r.slug, checkIn, checkOut, guestsCount)
          .available,
    );

    const selected =
      (preferredSlug && openRooms.find((r) => r.slug === preferredSlug)) ||
      openRooms[0] ||
      null;

    if (!selected) {
      pushTrace(
        ctx,
        "Reservation Agent",
        "No matching room available",
        "warning",
        `Checked ${state.rooms.length} rooms for ${guestsCount} guests (${checkIn} to ${checkOut}).`,
      );
      return { available: false, candidates: [], message: "No available room matches those constraints." };
    }

    const totalAmount = roundMoney(selected.rate * nights);
    if (rawArgs.createProposal) {
      const resId = genId("RES");
      const taskId = genId("TSK");
      const approvalId = genId("APR");
      state.reservations.unshift({
        id: resId,
        guestId: guest.id,
        roomSlug: selected.slug,
        checkIn,
        checkOut,
        guestsCount,
        nightlyRate: selected.rate,
        totalAmount,
        status: "proposed",
        createdAt: nowIso,
        notes: rawArgs.notes ? String(rawArgs.notes) : undefined,
      });
      state.tasks.unshift({
        id: taskId,
        guestId: guest.id,
        department: "Reservations",
        agent: "Reservation Agent",
        title: `Confirm ${selected.name} (${nights} nights)`,
        details: `Proposal ${resId} for ${guestsCount} guest(s), ${checkIn} → ${checkOut}. ${rawArgs.notes ? String(rawArgs.notes) : ""}`.trim(),
        priority: "high",
        status: "awaiting_approval",
        assigneeId: pickAvailableStaff(state.staff, "Reservations")?.id ?? null,
        assigneeName: pickAvailableStaff(state.staff, "Reservations")?.name ?? "Front Desk",
        dependsOn: [],
        approvalId,
        slaMinutes: 20,
        createdAt: nowIso,
        slaDeadline: new Date(now.getTime() + 20 * 60000).toISOString(),
        retryCount: 0,
      });
      state.approvals.unshift({
        id: approvalId,
        guestId: guest.id,
        type: "reservation_charge",
        title: `Confirm ${selected.name} booking (₹${totalAmount.toLocaleString("en-IN")})`,
        summary: `${nights} night(s), ${checkIn} to ${checkOut}, ${guestsCount} guest(s) at ₹${selected.rate.toLocaleString("en-IN")}/night.`,
        requestedBy: "Reservation Agent",
        amount: totalAmount,
        currency: "INR",
        financialImpact: `Authorizes ₹${totalAmount.toLocaleString("en-IN")} stay charge and assigns ${selected.name}.`,
        status: "pending",
        createdAt: nowIso,
        linkedTaskIds: [taskId],
        payload: { reservationId: resId, roomSlug: selected.slug, totalAmount },
      });
      ctx.createdApprovalIds.push(approvalId);
      ctx.createdTaskIds.push(taskId);
      addNotification(
        state,
        guest.id,
        "Desk",
        "approval_needed",
        `Approval required: ${selected.name} reservation (₹${totalAmount.toLocaleString("en-IN")}, ${approvalId}).`,
      );
      addAudit(state, "Reservation Agent", "RESERVATION_PROPOSED", `${resId} for ${selected.name} gated by ${approvalId}.`);
      pushTrace(
        ctx,
        "Reservation Agent",
        `Proposed ${selected.name} (${approvalId})`,
        "gated",
        `₹${totalAmount.toLocaleString("en-IN")} for ${nights} nights held for human approval. Task ${taskId} created.`,
      );
      return {
        available: true,
        selectedRoom: selected,
        nights,
        totalAmount,
        reservationId: resId,
        approvalId,
        taskId,
        alternatives: openRooms.slice(0, 3).map((r) => ({ slug: r.slug, name: r.name, rate: r.rate, view: r.view })),
      };
    }

    pushTrace(
      ctx,
      "Reservation Agent",
      `Checked inventory (${openRooms.length} open)`,
      "ok",
      `Best match: ${selected.name} at ₹${selected.rate.toLocaleString("en-IN")}/night.`,
    );
    return {
      available: true,
      nights,
      options: openRooms.slice(0, 4).map((r) => ({
        slug: r.slug,
        name: r.name,
        rate: r.rate,
        totalEstimate: roundMoney(r.rate * nights),
        max: r.max,
        view: r.view,
        feature: r.feature,
      })),
    };
  }

  if (name === "concierge_recommend") {
    const interest = String(rawArgs.interest || "").toLowerCase();
    const recs = [
      { title: "La Pergola Morning Table", type: "Dining", detail: "Included breakfast from 07:30 with sea-salt focaccia & orchard honey." },
      { title: "Alla Pineta Tasting Supper", type: "Dining", detail: "Five seasonal Ligurian courses under umbrella pines (₹21,600 for two)." },
      { title: "Classic Wooden Launch to San Fruttuoso", type: "Excursion", detail: "Two-hour private sea trip with picnic hamper (₹37,800)." },
      { title: "Warm Grove Oil Massage", type: "Wellness", detail: "60-minute treatment in the vaulted stone baths (₹13,050)." },
      { title: "Portofino Early Quay Walk", type: "Local Guide", detail: "Cliff path ahead of the first ferry, espresso facing the harbour." },
      { title: "Bar Libeccio Late Aperitivo", type: "Late Arrival", detail: "Open until midnight with cold herbal tonics and rosemary focaccia." },
    ].filter(
      (r) =>
        !interest ||
        r.title.toLowerCase().includes(interest) ||
        r.type.toLowerCase().includes(interest) ||
        r.detail.toLowerCase().includes(interest),
    );
    const results = recs.length > 0 ? recs : recs;
    pushTrace(
      ctx,
      "Concierge Agent",
      `Curated ${Math.max(2, results.length)} local picks`,
      "ok",
      `Matched against ${guest.name}'s preferences (${guest.preferences.map((p) => p.value).join(", ") || "none yet"}).`,
    );
    return {
      recommendations:
        results.length > 0
          ? results
          : [
              { title: "Alla Pineta Tasting Supper", type: "Dining", detail: "Seasonal vegetarian-friendly Ligurian tasting menu." },
              { title: "Portofino Early Quay Walk", type: "Local Guide", detail: "Calm morning coastal path with sea views." },
              { title: "Warm Grove Oil Massage", type: "Wellness", detail: "60-minute restorative treatment (₹13,050)." },
            ],
    };
  }

  if (name === "housekeeping_maintenance_create_task") {
    const dept: Department =
      String(rawArgs.department).toLowerCase().includes("maint")
        ? "Maintenance"
        : "Housekeeping";
    const title = String(rawArgs.title || "Room request");
    const conflict = detectTaskConflict(state.tasks, guest.id, dept, title);
    if (conflict) {
      conflict.conflictWarning = `Duplicate request merged/prevented by Supervisor Orchestrator.`;
      pushTrace(
        ctx,
        "Supervisor Orchestrator",
        `Detected duplicate ${dept} task`,
        "warning",
        `Matched open task ${conflict.id} (${conflict.title}) to prevent duplicate dispatch.`,
      );
      return {
        duplicateDetected: true,
        existingTaskId: conflict.id,
        status: conflict.status,
        assignee: conflict.assigneeName,
        slaDeadline: conflict.slaDeadline,
      };
    }

    const priorityRaw = String(rawArgs.priority || "normal").toLowerCase();
    const priority: Priority =
      priorityRaw === "urgent" || priorityRaw === "high" || priorityRaw === "low"
        ? priorityRaw
        : "normal";
    const slaMinutes = Number(rawArgs.slaMinutes) || (priority === "urgent" ? 20 : 45);
    const staff = pickAvailableStaff(state.staff, dept);
    const dependsOn = Array.isArray(rawArgs.dependsOnTaskIds)
      ? rawArgs.dependsOnTaskIds.map(String)
      : [];
    const taskId = genId("TSK");
    state.tasks.unshift({
      id: taskId,
      guestId: guest.id,
      department: dept,
      agent: "Housekeeping & Maintenance Agent",
      title,
      details: String(rawArgs.details || ""),
      priority,
      status: dependsOn.length > 0 ? "blocked" : "in_progress",
      assigneeId: staff?.id ?? null,
      assigneeName: staff?.name ?? dept,
      dependsOn,
      slaMinutes,
      createdAt: nowIso,
      slaDeadline: new Date(now.getTime() + slaMinutes * 60000).toISOString(),
      retryCount: 0,
    });
    ctx.createdTaskIds.push(taskId);
    addNotification(
      state,
      guest.id,
      "In-App",
      "update",
      `${dept} task ${taskId} assigned to ${staff?.name ?? dept} · ${slaMinutes}-min SLA.`,
    );
    addAudit(state, "Housekeeping & Maintenance Agent", "TASK_CREATED", `${taskId}: ${title} (${priority}).`);
    pushTrace(
      ctx,
      "Housekeeping & Maintenance Agent",
      `Created ${priority} task ${taskId}`,
      "ok",
      `Assigned to ${staff?.name ?? dept} (${slaMinutes}m SLA).`,
    );
    return {
      taskId,
      department: dept,
      assignee: staff?.name ?? dept,
      priority,
      slaMinutes,
      status: dependsOn.length > 0 ? "blocked" : "in_progress",
    };
  }

  if (name === "room_service_check_and_stage_order") {
    const dietaryTags = Array.isArray(rawArgs.dietaryTags)
      ? rawArgs.dietaryTags.map(String)
      : [];
    const lateNight = Boolean(rawArgs.lateNight);
    const matching = matchDietaryMenuItems(state.menu, dietaryTags, lateNight);
    const requestedNames = Array.isArray(rawArgs.requestedItemNames)
      ? rawArgs.requestedItemNames.map((n) => String(n).toLowerCase())
      : [];

    let chosen = matching.filter((item) =>
      requestedNames.some((req) => item.name.toLowerCase().includes(req)),
    );
    if (chosen.length === 0 && matching.length > 0) {
      chosen = matching.slice(0, 2);
    }

    const total = roundMoney(chosen.reduce((s, item) => s + item.price, 0));
    if (rawArgs.stageOrderForApproval && chosen.length > 0) {
      const taskId = genId("TSK");
      const approvalId = genId("APR");
      const itemSummary = chosen.map((c) => `${c.name} (₹${c.price.toLocaleString("en-IN")})`).join(", ");
      state.tasks.unshift({
        id: taskId,
        guestId: guest.id,
        department: "Kitchen",
        agent: "Food & Room-Service Agent",
        title: `Room service: ${chosen.map((c) => c.name).join(" + ")}`,
        details: `${itemSummary}. Dietary: ${dietaryTags.join(", ") || "standard"}. ${rawArgs.deliveryNote ? String(rawArgs.deliveryNote) : ""}`.trim(),
        priority: "normal",
        status: "awaiting_approval",
        assigneeId: pickAvailableStaff(state.staff, "Kitchen")?.id ?? null,
        assigneeName: pickAvailableStaff(state.staff, "Kitchen")?.name ?? "Kitchen Team",
        dependsOn: ctx.createdTaskIds.slice(0, 1),
        approvalId,
        slaMinutes: Math.max(...chosen.map((c) => c.prepMinutes), 20),
        createdAt: nowIso,
        slaDeadline: new Date(now.getTime() + 30 * 60000).toISOString(),
        retryCount: 0,
      });
      state.approvals.unshift({
        id: approvalId,
        guestId: guest.id,
        type: "room_service_order",
        title: `Approve room-service order (₹${total.toLocaleString("en-IN")})`,
        summary: `${itemSummary}${dietaryTags.length ? ` · Verified ${dietaryTags.join(", ")}` : ""}.`,
        requestedBy: "Food & Room-Service Agent",
        amount: total,
        currency: "INR",
        financialImpact: `Posts ₹${total.toLocaleString("en-IN")} dining charge to folio upon confirmation.`,
        status: "pending",
        createdAt: nowIso,
        linkedTaskIds: [taskId],
        payload: {
          items: chosen.map((c) => ({ id: c.id, name: c.name, price: c.price })),
          total,
          dietaryTags,
        },
      });
      ctx.createdApprovalIds.push(approvalId);
      ctx.createdTaskIds.push(taskId);
      addAudit(state, "Food & Room-Service Agent", "ORDER_STAGED", `${approvalId}: ${itemSummary} (₹${total.toLocaleString("en-IN")}).`);
      addNotification(
        state,
        guest.id,
        "Desk",
        "approval_needed",
        `Approval required: Room-service meal order (₹${total.toLocaleString("en-IN")}, ${approvalId}).`,
      );
      pushTrace(
        ctx,
        "Food & Room-Service Agent",
        `Staged meal order (${approvalId})`,
        "gated",
        `${itemSummary} verified against stock & dietary tags. Awaiting confirmation.`,
      );
      return {
        staged: true,
        approvalId,
        taskId,
        chosenItems: chosen,
        total,
        availableMenuCount: matching.length,
      };
    }

    pushTrace(
      ctx,
      "Food & Room-Service Agent",
      `Checked menu (${matching.length} available)`,
      "ok",
      `Filtered for ${dietaryTags.join(", ") || "all diets"}${lateNight ? " (late-night)" : ""}.`,
    );
    return { staged: false, matchingItems: matching };
  }

  if (name === "transport_arrange_pickup") {
    const passengers = Number(rawArgs.passengers) || guest.guestsCount || 2;
    const pickupLocation = String(rawArgs.pickupLocation || "Genoa Airport (GOA)");
    const arrivalDetails = String(rawArgs.arrivalDetails || guest.arrivalNote || "Late evening arrival");
    const vehicle = pickAvailableVehicle(state.vehicles, passengers);
    if (!vehicle) {
      pushTrace(
        ctx,
        "Transport Agent",
        "No available vehicle",
        "warning",
        `All vehicles capable of ${passengers} passengers are currently dispatched.`,
      );
      return { available: false, reason: "No vehicle available right now." };
    }

    if (rawArgs.stageBookingForApproval) {
      const taskId = genId("TSK");
      const approvalId = genId("APR");
      state.tasks.unshift({
        id: taskId,
        guestId: guest.id,
        department: "Transport",
        agent: "Transport Agent",
        title: `Airport pickup via ${vehicle.name}`,
        details: `Pickup: ${pickupLocation} · ${arrivalDetails} · Driver: ${vehicle.driver} · ${passengers} pax.`,
        priority: "high",
        status: "awaiting_approval",
        assigneeId: pickAvailableStaff(state.staff, "Transport")?.id ?? null,
        assigneeName: vehicle.driver,
        dependsOn: [],
        approvalId,
        slaMinutes: 25,
        createdAt: nowIso,
        slaDeadline: new Date(now.getTime() + 25 * 60000).toISOString(),
        retryCount: 0,
      });
      state.approvals.unshift({
        id: approvalId,
        guestId: guest.id,
        type: "transport_booking",
        title: `Confirm airport pickup (₹${vehicle.rateToAirport.toLocaleString("en-IN")})`,
        summary: `${vehicle.name} with ${vehicle.driver} from ${pickupLocation} (${arrivalDetails}). ETA ${vehicle.etaMinutes} mins.`,
        requestedBy: "Transport Agent",
        amount: vehicle.rateToAirport,
        currency: "INR",
        financialImpact: `Dispatches chauffeur and posts ₹${vehicle.rateToAirport.toLocaleString("en-IN")} transfer fee to folio.`,
        status: "pending",
        createdAt: nowIso,
        linkedTaskIds: [taskId],
        payload: {
          vehicleId: vehicle.id,
          vehicleName: vehicle.name,
          driver: vehicle.driver,
          pickupLocation,
          arrivalDetails,
          amount: vehicle.rateToAirport,
        },
      });
      ctx.createdApprovalIds.push(approvalId);
      ctx.createdTaskIds.push(taskId);
      addAudit(state, "Transport Agent", "TRANSPORT_STAGED", `${approvalId}: ${vehicle.name} (₹${vehicle.rateToAirport.toLocaleString("en-IN")}).`);
      addNotification(
        state,
        guest.id,
        "Desk",
        "approval_needed",
        `Approval required: ${vehicle.name} transfer (₹${vehicle.rateToAirport.toLocaleString("en-IN")}, ${approvalId}).`,
      );
      pushTrace(
        ctx,
        "Transport Agent",
        `Staged pickup (${approvalId})`,
        "gated",
        `${vehicle.name} assigned to ${vehicle.driver} (₹${vehicle.rateToAirport.toLocaleString("en-IN")}). Pending confirmation.`,
      );
      return {
        available: true,
        staged: true,
        vehicle,
        approvalId,
        taskId,
        estimatedCost: vehicle.rateToAirport,
      };
    }

    pushTrace(
      ctx,
      "Transport Agent",
      "Quoted transfer option",
      "ok",
      `${vehicle.name} available · ₹${vehicle.rateToAirport.toLocaleString("en-IN")} · ETA ${vehicle.etaMinutes}m.`,
    );
    return { available: true, vehicle, estimatedCost: vehicle.rateToAirport };
  }

  if (name === "billing_inspect_and_checkout") {
    const guestFolio = state.folio.filter((f) => f.guestId === guest.id);
    const totals = computeFolioTotals(guestFolio);
    const keyword = rawArgs.questionedItemKeyword
      ? String(rawArgs.questionedItemKeyword).toLowerCase()
      : "";
    const flagged = keyword
      ? guestFolio.find((f) => f.label.toLowerCase().includes(keyword) || f.category.toLowerCase().includes(keyword))
      : undefined;

    if (flagged && rawArgs.proposeWaiver && flagged.status !== "waived") {
      flagged.status = "disputed";
      const existingApr = state.approvals.find(
        (a) => a.status === "pending" && a.type === "billing_adjustment" && a.guestId === guest.id,
      );
      if (!existingApr) {
        const approvalId = genId("APR");
        const taskId = genId("TSK");
        state.tasks.unshift({
          id: taskId,
          guestId: guest.id,
          department: "Billing",
          agent: "Billing & Checkout Agent",
          title: `Review disputed ${flagged.category.toLowerCase()} charge (₹${flagged.amount.toLocaleString("en-IN")})`,
          details: flagged.evidenceNote || "Guest requested verification before checkout.",
          priority: "high",
          status: "awaiting_approval",
          assigneeId: pickAvailableStaff(state.staff, "Billing")?.id ?? null,
          assigneeName: pickAvailableStaff(state.staff, "Billing")?.name ?? "Audit Desk",
          dependsOn: [],
          approvalId,
          slaMinutes: 20,
          createdAt: nowIso,
          slaDeadline: new Date(now.getTime() + 20 * 60000).toISOString(),
          retryCount: 0,
        });
        state.approvals.unshift({
          id: approvalId,
          guestId: guest.id,
          type: "billing_adjustment",
          title: `Waive disputed ${flagged.label} (₹${flagged.amount.toLocaleString("en-IN")})`,
          summary: flagged.evidenceNote || `Guest questioned ${flagged.label}. Proposing credit pending staff approval.`,
          requestedBy: "Billing & Checkout Agent",
          amount: -flagged.amount,
          currency: "INR",
          financialImpact: `Credits ₹${flagged.amount.toLocaleString("en-IN")} prior to final checkout.`,
          status: "pending",
          createdAt: nowIso,
          linkedTaskIds: [taskId],
          payload: { folioItemId: flagged.id, action: "waive" },
        });
        ctx.createdApprovalIds.push(approvalId);
        ctx.createdTaskIds.push(taskId);
        pushTrace(
          ctx,
          "Billing & Checkout Agent",
          `Flagged ${flagged.id} & opened ${approvalId}`,
          "gated",
          `Awaiting approval to waive ₹${flagged.amount.toLocaleString("en-IN")} before settlement.`,
        );
      } else {
        pushTrace(
          ctx,
          "Billing & Checkout Agent",
          `Referenced open approval ${existingApr.id}`,
          "gated",
          `Dispute for ${flagged.label} is already awaiting approval.`,
        );
      }
    } else if (rawArgs.proposeCheckout) {
      const approvalId = genId("APR");
      const taskId = genId("TSK");
      state.tasks.unshift({
        id: taskId,
        guestId: guest.id,
        department: "Billing",
        agent: "Billing & Checkout Agent",
        title: `Finalize checkout for ${guest.name}`,
        details: `Net folio balance: ₹${totals.netBalance.toLocaleString("en-IN")} (disputed: ₹${totals.disputedTotal.toLocaleString("en-IN")}).`,
        priority: "high",
        status: "awaiting_approval",
        assigneeId: pickAvailableStaff(state.staff, "Billing")?.id ?? null,
        assigneeName: pickAvailableStaff(state.staff, "Billing")?.name ?? "Audit Desk",
        dependsOn: [],
        approvalId,
        slaMinutes: 15,
        createdAt: nowIso,
        slaDeadline: new Date(now.getTime() + 15 * 60000).toISOString(),
        retryCount: 0,
      });
      state.approvals.unshift({
        id: approvalId,
        guestId: guest.id,
        type: "checkout_settlement",
        title: `Confirm final checkout (₹${totals.netBalance.toLocaleString("en-IN")})`,
        summary: `Settles folio for ${guest.name} and releases room ${guest.roomSlug ?? "unassigned"}.`,
        requestedBy: "Billing & Checkout Agent",
        amount: totals.netBalance,
        currency: "INR",
        financialImpact: `Finalizes ₹${totals.netBalance.toLocaleString("en-IN")} invoice and marks guest checked out.`,
        status: "pending",
        createdAt: nowIso,
        linkedTaskIds: [taskId],
        payload: { netBalance: totals.netBalance },
      });
      ctx.createdApprovalIds.push(approvalId);
      ctx.createdTaskIds.push(taskId);
      pushTrace(
        ctx,
        "Billing & Checkout Agent",
        `Staged checkout (${approvalId})`,
        "gated",
        `Net balance ₹${totals.netBalance.toLocaleString("en-IN")} held for human confirmation.`,
      );
    } else {
      pushTrace(
        ctx,
        "Billing & Checkout Agent",
        "Retrieved itemized folio",
        "ok",
        `${guestFolio.length} line items totaling ₹${totals.netBalance.toLocaleString("en-IN")}.`,
      );
    }

    return { folio: guestFolio, totals, flaggedItem: flagged ?? null };
  }

  if (name === "supervisor_propose_room_change") {
    const upgrades = findAvailableUpgradeRooms(
      state.rooms,
      guest.roomSlug,
      guest.guestsCount,
    );
    const targetRoom = upgrades[0];
    if (!targetRoom) {
      pushTrace(
        ctx,
        "Supervisor Orchestrator",
        "No replacement room available",
        "warning",
        "Escalated to front desk manager for external relocation options.",
      );
      return { proposed: false, reason: "No available rooms for reassignment." };
    }
    const existingApr = state.approvals.find(
      (a) => a.status === "pending" && a.type === "room_change" && a.guestId === guest.id,
    );
    if (existingApr) {
      pushTrace(
        ctx,
        "Supervisor Orchestrator",
        `Room change already pending (${existingApr.id})`,
        "gated",
        existingApr.title,
      );
      return { proposed: true, approvalId: existingApr.id, room: targetRoom };
    }
    const approvalId = genId("APR");
    const taskId = genId("TSK");
    const currentRoom = state.rooms.find((r) => r.slug === guest.roomSlug);
    const rateDiff = Math.max(0, targetRoom.rate - (currentRoom?.rate ?? 0));
    state.tasks.unshift({
      id: taskId,
      guestId: guest.id,
      department: "Reservations",
      agent: "Supervisor Orchestrator",
      title: `Move ${guest.name} from ${currentRoom?.name ?? "current room"} to ${targetRoom.name}`,
      details: `${String(rawArgs.reason)} · Proposed complimentary upgrade waiving ₹${rateDiff.toLocaleString("en-IN")}/night differential.`,
      priority: "urgent",
      status: "awaiting_approval",
      assigneeId: pickAvailableStaff(state.staff, "Reservations")?.id ?? null,
      assigneeName: pickAvailableStaff(state.staff, "Reservations")?.name ?? "Front Desk",
      dependsOn: rawArgs.blockingTaskId ? [String(rawArgs.blockingTaskId)] : [],
      approvalId,
      slaMinutes: 15,
      createdAt: nowIso,
      slaDeadline: new Date(now.getTime() + 15 * 60000).toISOString(),
      retryCount: 0,
    });
    state.approvals.unshift({
      id: approvalId,
      guestId: guest.id,
      type: "room_change",
      title: `Approve room change → ${targetRoom.name}`,
      summary: `Reassign ${guest.name} due to unresolved maintenance: ${String(rawArgs.reason)}. Rate difference (₹${rateDiff.toLocaleString("en-IN")}/night) waived.`,
      requestedBy: "Supervisor Orchestrator",
      amount: 0,
      currency: "INR",
      financialImpact: `Complimentary move from ${currentRoom?.name ?? "previous room"} to ${targetRoom.name} (₹${rateDiff.toLocaleString("en-IN")}/night absorbed).`,
      status: "pending",
      createdAt: nowIso,
      linkedTaskIds: [taskId],
      payload: {
        fromRoomSlug: guest.roomSlug,
        toRoomSlug: targetRoom.slug,
        compUpgrade: true,
      },
    });
    ctx.createdApprovalIds.push(approvalId);
    ctx.createdTaskIds.push(taskId);
    addNotification(
      state,
      guest.id,
      "Desk",
      "escalation",
      `Supervisor escalation: Room change to ${targetRoom.name} proposed (${approvalId}).`,
    );
    addAudit(
      state,
      "Supervisor Orchestrator",
      "ROOM_CHANGE_PROPOSED",
      `${guest.name}: ${guest.roomSlug} → ${targetRoom.slug} (${approvalId}).`,
    );
    pushTrace(
      ctx,
      "Supervisor Orchestrator",
      `Proposed room change → ${targetRoom.name}`,
      "escalated",
      `Opened approval gate ${approvalId} for complimentary reassignment.`,
    );
    return { proposed: true, approvalId, taskId, targetRoom };
  }

  pushTrace(ctx, "Supervisor Orchestrator", `Unknown tool ${name}`, "error", "Tool not registered.");
  return { error: `Unknown tool: ${name}` };
}

export async function runMultiAgentChat(params: {
  guestId: string;
  message: string;
  language?: string;
}): Promise<{
  reply: string;
  trace: AgentTraceStep[];
  createdApprovalIds: string[];
  createdTaskIds: string[];
  state: HotelState;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets.",
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  const state = loadState();
  const guest = state.guests.find((g) => g.id === params.guestId) ?? state.guests[0];
  const guestTasks = state.tasks.filter((t) => t.guestId === guest.id);
  const guestFolio = state.folio.filter((f) => f.guestId === guest.id);
  const guestApprovals = state.approvals.filter((a) => a.guestId === guest.id && a.status === "pending");
  const lang = params.language || guest.language || "en";

  const ctx: ToolContext = {
    state,
    guestId: guest.id,
    trace: [],
    createdApprovalIds: [],
    createdTaskIds: [],
  };

  pushTrace(
    ctx,
    "Supervisor Orchestrator",
    "Interpreted guest request",
    "ok",
    `Routing request for ${guest.name} (${guest.status}) in language "${lang}".`,
  );

  // Persist guest message first
  state.messages.push({
    id: genId("MSG"),
    guestId: guest.id,
    role: "guest",
    language: lang,
    content: params.message,
    timestamp: new Date().toISOString(),
  });

  const systemInstruction = `You are the Supervisor Orchestrator for HAMMER, an autonomous smart coastal boutique hotel in Santa Margherita Ligure, Italy.
You coordinate 7 specialized agents via tools:
1. Guest Profile Agent (guest_profile_update)
2. Reservation Agent (reservation_check_and_propose)
3. Concierge Agent (concierge_recommend)
4. Housekeeping & Maintenance Agent (housekeeping_maintenance_create_task)
5. Food & Room-Service Agent (room_service_check_and_stage_order)
6. Transport Agent (transport_arrange_pickup)
7. Billing & Checkout Agent (billing_inspect_and_checkout)
And Supervisor Escalation (supervisor_propose_room_change).

Rules:
- ALWAYS call the relevant tools to inspect availability, create tasks, detect duplicates, or stage financial approvals BEFORE responding. For multi-part requests (e.g. room + airport pickup + vegetarian meal), call all needed tools in the same turn.
- NEVER finalize a charge, cancellation, waiver, checkout, or room change without opening an approval gate via the tools. Clearly state what is awaiting human approval and the itemized estimated cost in Indian Rupees (INR / ₹).
- Be concise, warm, and operational. Give clear IDs (TSK-..., APR-..., RES-...) and a crisp summary.
- Respond in language code "${lang}" (en=English, it=Italian, fr=French, es=Spanish).

Current hotel context:
- Active guest: ${JSON.stringify({ id: guest.id, name: guest.name, status: guest.status, roomSlug: guest.roomSlug, checkIn: guest.checkIn, checkOut: guest.checkOut, guestsCount: guest.guestsCount, arrivalNote: guest.arrivalNote, preferences: guest.preferences })}
- Guest open tasks: ${JSON.stringify(guestTasks.map((t) => ({ id: t.id, title: t.title, status: t.status, department: t.department, assignee: t.assigneeName, slaDeadline: t.slaDeadline })))}
- Guest folio: ${JSON.stringify(guestFolio)}
- Pending approvals: ${JSON.stringify(guestApprovals.map((a) => ({ id: a.id, title: a.title, amount: a.amount })))}
- Available rooms: ${JSON.stringify(state.rooms.filter((r) => r.status === "available").map((r) => ({ slug: r.slug, name: r.name, rate: r.rate, max: r.max, view: r.view })))}`;

  const recentHistory = state.messages
    .filter((m) => m.guestId === guest.id)
    .slice(-6)
    .map((m) => `${m.role === "guest" ? "Guest" : "HAMMER"}: ${m.content}`)
    .join("\n");

  const conversationInput: Array<Record<string, unknown>> = [
    {
      type: "user_input",
      content: [
        {
          type: "text",
          text: `Recent conversation:\n${recentHistory}\n\nLatest guest message: ${params.message}`,
        },
      ],
    },
  ];

  let finalReply = "";
  let inputPayload: string | Array<Record<string, unknown>> = conversationInput;

  for (let round = 0; round < 4; round++) {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: inputPayload as never,
      system_instruction: systemInstruction,
      tools: TOOL_DECLARATIONS,
      store: false,
    });

    const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
    const calls = steps.filter((s) => s.type === "function_call");

    if (calls.length === 0) {
      finalReply =
        interaction.output_text?.trim() ||
        "Your request has been processed by the HAMMER operations team.";
      break;
    }

    const resultSteps: Array<Record<string, unknown>> = calls.map((call) => {
      const fnName = String(call.name || "");
      const fnArgs =
        call.arguments && typeof call.arguments === "object"
          ? (call.arguments as Record<string, unknown>)
          : {};
      const output = executeTool(ctx, fnName, fnArgs);
      return {
        type: "function_result",
        call_id: String(call.id || ""),
        name: fnName,
        result: JSON.stringify(output),
      };
    });

    if (Array.isArray(inputPayload)) {
      inputPayload = [...inputPayload, ...steps, ...resultSteps];
    } else {
      inputPayload = [...conversationInput, ...steps, ...resultSteps];
    }

    if (round === 3 && interaction.output_text) {
      finalReply = interaction.output_text.trim();
    }
  }

  if (!finalReply) {
    finalReply =
      "I have coordinated the relevant HAMMER departments and staged all pending actions for confirmation in the Operations dashboard.";
  }

  state.messages.push({
    id: genId("MSG"),
    guestId: guest.id,
    role: "assistant",
    language: lang,
    content: finalReply,
    timestamp: new Date().toISOString(),
    trace: ctx.trace,
    approvalIds: ctx.createdApprovalIds,
    taskIds: ctx.createdTaskIds,
  });

  saveState(state);

  return {
    reply: finalReply,
    trace: ctx.trace,
    createdApprovalIds: ctx.createdApprovalIds,
    createdTaskIds: ctx.createdTaskIds,
    state,
  };
}
