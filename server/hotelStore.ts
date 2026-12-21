import fs from "node:fs";
import path from "node:path";
import type { HotelState } from "./types";

const STATE_FILE = path.resolve(process.cwd(), ".hammer-state.json");

function minutesFromNow(mins: number): string {
  return new Date(Date.now() + mins * 60000).toISOString();
}

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60000).toISOString();
}

export function createSeedState(): HotelState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const addDays = (n: number) =>
    new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

  return {
    hotelName: "HAMMER",
    updatedAt: now,
    rooms: [
      {
        slug: "limone",
        name: "Limone Room",
        type: "Rooms",
        rate: 44100,
        max: 2,
        size: 28,
        view: "Citrus orchard",
        level: "Garden level",
        feature: "Walled courtyard",
        status: "available",
      },
      {
        slug: "onda",
        name: "Onda Room",
        type: "Rooms",
        rate: 52200,
        max: 2,
        size: 33,
        view: "Bay of Tigullio",
        level: "First storey",
        feature: "Seafront desk",
        status: "occupied",
        currentGuestId: "guest-marco",
      },
      {
        slug: "rosa",
        name: "Rosa Room",
        type: "Rooms",
        rate: 58500,
        max: 2,
        size: 38,
        view: "Coast & rooftops",
        level: "Second storey",
        feature: "Small stone balcony",
        status: "available",
      },
      {
        slug: "oliva",
        name: "Oliva Suite",
        type: "Suites",
        rate: 66600,
        max: 3,
        size: 44,
        view: "Ancient olives",
        level: "Lower garden",
        feature: "Covered stone patio",
        status: "available",
      },
      {
        slug: "maiolica",
        name: "Maiolica Suite",
        type: "Suites",
        rate: 81900,
        max: 3,
        size: 58,
        view: "Wide gulf vista",
        level: "First storey",
        feature: "Arched sea loggia",
        status: "occupied",
        currentGuestId: "guest-luca",
      },
      {
        slug: "solare",
        name: "Solare Suite",
        type: "Suites",
        rate: 103500,
        max: 3,
        size: 72,
        view: "Westward bay",
        level: "Second storey",
        feature: "Private roof terrace",
        status: "occupied",
        currentGuestId: "guest-priya",
      },
      {
        slug: "vela",
        name: "Vela Suite",
        type: "Suites",
        rate: 124200,
        max: 4,
        size: 88,
        view: "Port & horizon",
        level: "Upper eaves",
        feature: "Two separate bedrooms",
        status: "available",
      },
      {
        slug: "hammer",
        name: "HAMMER Suite",
        type: "Suites",
        rate: 172800,
        max: 4,
        size: 120,
        view: "Headland & sea",
        level: "West wing",
        feature: "Private cliffside pool",
        status: "available",
      },
    ],
    guests: [
      {
        id: "guest-elena",
        name: "Elena Vance",
        email: "elena.vance@example.com",
        language: "en",
        roomSlug: null,
        checkIn: today,
        checkOut: addDays(3),
        guestsCount: 2,
        status: "arriving",
        arrivalNote: "Flight LH-284 arriving Genoa Airport at 23:20",
        loyaltyTier: "Returning",
        preferences: [
          {
            key: "Diet",
            value: "Vegetarian",
            consented: true,
            updatedAt: minutesAgo(120),
          },
          {
            key: "Pillow",
            value: "Feather-free",
            consented: true,
            updatedAt: minutesAgo(120),
          },
        ],
      },
      {
        id: "guest-marco",
        name: "Marco Bellini",
        email: "marco.bellini@example.com",
        language: "it",
        roomSlug: "onda",
        checkIn: addDays(-1),
        checkOut: addDays(2),
        guestsCount: 2,
        status: "in_house",
        loyaltyTier: "Founders",
        preferences: [
          {
            key: "Room temperature",
            value: "Cool (19°C)",
            consented: true,
            updatedAt: minutesAgo(400),
          },
          {
            key: "Morning drink",
            value: "Double espresso",
            consented: true,
            updatedAt: minutesAgo(400),
          },
        ],
      },
      {
        id: "guest-priya",
        name: "Priya Nair",
        email: "priya.nair@example.com",
        language: "en",
        roomSlug: "solare",
        checkIn: addDays(-2),
        checkOut: today,
        guestsCount: 1,
        status: "checkout_pending",
        loyaltyTier: "Returning",
        preferences: [
          {
            key: "Dietary note",
            value: "Gluten-free breakfast",
            consented: true,
            updatedAt: minutesAgo(900),
          },
          {
            key: "Receipt format",
            value: "Itemized PDF",
            consented: true,
            updatedAt: minutesAgo(900),
          },
        ],
      },
      {
        id: "guest-luca",
        name: "Luca Moretti",
        email: "luca.moretti@example.com",
        language: "fr",
        roomSlug: "maiolica",
        checkIn: addDays(-1),
        checkOut: addDays(4),
        guestsCount: 2,
        status: "in_house",
        loyaltyTier: "Guest",
        preferences: [
          {
            key: "Interests",
            value: "Boat excursions, coastal trails",
            consented: true,
            updatedAt: minutesAgo(500),
          },
        ],
      },
    ],
    reservations: [
      {
        id: "RES-4102",
        guestId: "guest-marco",
        roomSlug: "onda",
        checkIn: addDays(-1),
        checkOut: addDays(2),
        guestsCount: 2,
        nightlyRate: 52200,
        totalAmount: 156600,
        status: "confirmed",
        createdAt: minutesAgo(1500),
      },
      {
        id: "RES-4103",
        guestId: "guest-priya",
        roomSlug: "solare",
        checkIn: addDays(-2),
        checkOut: today,
        guestsCount: 1,
        nightlyRate: 103500,
        totalAmount: 207000,
        status: "confirmed",
        createdAt: minutesAgo(2900),
      },
      {
        id: "RES-4104",
        guestId: "guest-luca",
        roomSlug: "maiolica",
        checkIn: addDays(-1),
        checkOut: addDays(4),
        guestsCount: 2,
        nightlyRate: 81900,
        totalAmount: 409500,
        status: "confirmed",
        createdAt: minutesAgo(1800),
      },
    ],
    menu: [
      {
        id: "menu-trofie",
        name: "Trofie al Pesto Genovese",
        category: "Late Night",
        price: 2340,
        available: true,
        lateNight: true,
        dietary: ["vegetarian"],
        prepMinutes: 18,
        description: "Hand-rolled Ligurian pasta with basil pesto, green beans, and aged pecorino.",
      },
      {
        id: "menu-pansoti",
        name: "Herb Pansoti & Walnut Sauce",
        category: "Main",
        price: 2700,
        available: true,
        lateNight: true,
        dietary: ["vegetarian"],
        prepMinutes: 20,
        description: "Wild-green stuffed pasta finished in toasted Ligurian walnut cream.",
      },
      {
        id: "menu-focaccia",
        name: "Warm Rosemary Focaccia & Burrata",
        category: "Late Night",
        price: 1620,
        available: true,
        lateNight: true,
        dietary: ["vegetarian"],
        prepMinutes: 10,
        description: "Sea-salt focaccia with chilled burrata, confit cherry tomatoes, and grove oil.",
      },
      {
        id: "menu-salad",
        name: "Grilled Fennel & Citrus Salad",
        category: "Starter",
        price: 1710,
        available: true,
        lateNight: true,
        dietary: ["vegetarian", "vegan", "gluten-free"],
        prepMinutes: 12,
        description: "Shaved orchard orange, roasted fennel, taggiasca olives, and pine nuts.",
      },
      {
        id: "menu-bream",
        name: "Line-Caught Sea Bream",
        category: "Main",
        price: 3420,
        available: true,
        lateNight: false,
        dietary: ["gluten-free", "pescatarian"],
        prepMinutes: 25,
        description: "Roasted with taggiasca olives, capers, and preserved lemon.",
      },
      {
        id: "menu-soup",
        name: "Minestrone alla Genovese",
        category: "Late Night",
        price: 1980,
        available: true,
        lateNight: true,
        dietary: ["vegetarian", "vegan", "gluten-free"],
        prepMinutes: 14,
        description: "Slow-simmered garden vegetables finished with a spoonful of fresh basil oil.",
      },
      {
        id: "menu-tiramisu",
        name: "Citrus Mascarpone Tiramisu",
        category: "Dessert",
        price: 1260,
        available: false,
        lateNight: true,
        dietary: ["vegetarian"],
        prepMinutes: 8,
        description: "Sold out this evening; orchard lemon sorbet is available instead.",
      },
      {
        id: "menu-sorbet",
        name: "Orchard Lemon Sorbet",
        category: "Dessert",
        price: 1080,
        available: true,
        lateNight: true,
        dietary: ["vegetarian", "vegan", "gluten-free"],
        prepMinutes: 5,
        description: "Pressed from HAMMER terrace lemons with fresh mint leaf.",
      },
    ],
    vehicles: [
      {
        id: "veh-sedan",
        name: "Mercedes E-Class Sedan",
        capacity: 3,
        available: true,
        rateToAirport: 11250,
        etaMinutes: 38,
        driver: "Davide Conti",
      },
      {
        id: "veh-vclass",
        name: "Mercedes V-Class Minivan",
        capacity: 6,
        available: true,
        rateToAirport: 14850,
        etaMinutes: 42,
        driver: "Matteo Ferri",
      },
      {
        id: "veh-launch",
        name: "Classic Wooden Launch (Port Transfer)",
        capacity: 4,
        available: false,
        rateToAirport: 21600,
        etaMinutes: 50,
        driver: "Giorgio Serra",
      },
    ],
    staff: [
      { id: "stf-1", name: "Chiara Rossi", department: "Housekeeping", available: true, shift: "Evening (16:00–00:00)" },
      { id: "stf-2", name: "Paolo Bianchi", department: "Maintenance", available: true, shift: "On-call (24h)", activeTaskId: "TSK-101" },
      { id: "stf-3", name: "Chef Marta Gallo", department: "Kitchen", available: true, shift: "Late Service (18:00–01:00)" },
      { id: "stf-4", name: "Davide Conti", department: "Transport", available: true, shift: "Night Dispatch (20:00–04:00)" },
      { id: "stf-5", name: "Sofia Ferraro", department: "Reservations", available: true, shift: "Front Desk (24h)" },
      { id: "stf-6", name: "Lorenzo Neri", department: "Billing", available: true, shift: "Audit Desk (08:00–22:00)" },
      { id: "stf-7", name: "Beatrice Riva", department: "Concierge", available: true, shift: "Guest Desk (07:00–23:00)" },
    ],
    tasks: [
      {
        id: "TSK-101",
        guestId: "guest-marco",
        department: "Maintenance",
        agent: "Housekeeping & Maintenance Agent",
        title: "Inspect air-conditioning unit in Onda Room",
        details: "Guest reported AC blowing warm air; target temperature 19°C requested.",
        priority: "urgent",
        status: "in_progress",
        assigneeId: "stf-2",
        assigneeName: "Paolo Bianchi",
        dependsOn: [],
        slaMinutes: 20,
        createdAt: minutesAgo(14),
        slaDeadline: minutesFromNow(6),
        retryCount: 0,
        scenarioTag: "scenario-2",
      },
      {
        id: "TSK-102",
        guestId: "guest-priya",
        department: "Billing",
        agent: "Billing & Checkout Agent",
        title: "Audit disputed minibar charge (₹3,780) for Solare Suite",
        details: "Verify smart-sensor timestamp vs. housekeeping restock log before final settlement.",
        priority: "high",
        status: "awaiting_approval",
        assigneeId: "stf-6",
        assigneeName: "Lorenzo Neri",
        dependsOn: [],
        approvalId: "APR-201",
        slaMinutes: 30,
        createdAt: minutesAgo(18),
        slaDeadline: minutesFromNow(12),
        retryCount: 0,
        scenarioTag: "scenario-3",
      },
      {
        id: "TSK-103",
        guestId: "guest-luca",
        department: "Concierge",
        agent: "Concierge Agent",
        title: "Prepare San Fruttuoso morning boat itinerary",
        details: "Confirm sea swell forecast and pack picnic hamper notice.",
        priority: "normal",
        status: "completed",
        assigneeId: "stf-7",
        assigneeName: "Beatrice Riva",
        dependsOn: [],
        slaMinutes: 60,
        createdAt: minutesAgo(95),
        slaDeadline: minutesAgo(35),
        completedAt: minutesAgo(50),
        retryCount: 0,
      },
      {
        id: "TSK-104",
        guestId: "guest-luca",
        department: "Housekeeping",
        agent: "Housekeeping & Maintenance Agent",
        title: "Evening turndown & extra pool towels for Maiolica",
        details: "Standard turndown with chilled Vermentino glassware.",
        priority: "low",
        status: "pending",
        assigneeId: "stf-1",
        assigneeName: "Chiara Rossi",
        dependsOn: [],
        slaMinutes: 45,
        createdAt: minutesAgo(8),
        slaDeadline: minutesFromNow(37),
        retryCount: 0,
      },
    ],
    approvals: [
      {
        id: "APR-201",
        guestId: "guest-priya",
        type: "billing_adjustment",
        title: "Waive disputed minibar charge (₹3,780)",
        summary:
          "Solare Suite smart-bar sensor logged a ₹3,780 Aperitivo Kit restock event during afternoon housekeeping turnover rather than guest consumption.",
        requestedBy: "Billing & Checkout Agent",
        amount: -3780,
        currency: "INR",
        financialImpact: "Waives ₹3,780 disputed minibar line item before checkout settlement.",
        status: "pending",
        createdAt: minutesAgo(16),
        linkedTaskIds: ["TSK-102"],
        payload: { folioItemId: "FOL-304", action: "waive" },
      },
    ],
    folio: [
      {
        id: "FOL-301",
        guestId: "guest-marco",
        category: "Room",
        label: "Onda Room (3 nights @ ₹52,200)",
        amount: 156600,
        timestamp: minutesAgo(1440),
        status: "posted",
      },
      {
        id: "FOL-302",
        guestId: "guest-priya",
        category: "Room",
        label: "Solare Suite (2 nights @ ₹1,03,500)",
        amount: 207000,
        timestamp: minutesAgo(2880),
        status: "posted",
      },
      {
        id: "FOL-303",
        guestId: "guest-priya",
        category: "Dining",
        label: "Alla Pineta Tasting Table",
        amount: 10800,
        timestamp: minutesAgo(1020),
        status: "posted",
      },
      {
        id: "FOL-304",
        guestId: "guest-priya",
        category: "Minibar",
        label: "Artisan Aperitivo Minibar Kit",
        amount: 3780,
        timestamp: minutesAgo(310),
        status: "disputed",
        evidenceNote: "Timestamp coincides with 15:18 housekeeping restock scan.",
      },
      {
        id: "FOL-305",
        guestId: "guest-luca",
        category: "Room",
        label: "Maiolica Suite (5 nights @ ₹81,900)",
        amount: 409500,
        timestamp: minutesAgo(1800),
        status: "posted",
      },
      {
        id: "FOL-306",
        guestId: "guest-luca",
        category: "Spa",
        label: "Warm Grove Oil Massage",
        amount: 13050,
        timestamp: minutesAgo(240),
        status: "posted",
      },
    ],
    messages: [
      {
        id: "MSG-1",
        guestId: "guest-elena",
        role: "assistant",
        language: "en",
        content:
          "Welcome to HAMMER. I can coordinate reservations, airport transfers, dietary room service, housekeeping, maintenance, local recommendations, and checkout in one request. Every charge or room change is held for human approval before execution.",
        timestamp: minutesAgo(60),
      },
      {
        id: "MSG-2",
        guestId: "guest-marco",
        role: "guest",
        language: "it",
        content: "The air conditioning in Onda Room isn't cooling below 24°C.",
        timestamp: minutesAgo(15),
      },
      {
        id: "MSG-3",
        guestId: "guest-marco",
        role: "assistant",
        language: "en",
        content:
          "I have logged an urgent maintenance task (TSK-101) assigned to Paolo Bianchi with a 20-minute SLA. If the AC cannot be restored in time, the Supervisor Orchestrator will check suite availability and propose a room change for staff approval.",
        timestamp: minutesAgo(14),
        taskIds: ["TSK-101"],
        trace: [
          {
            id: "tr-seed-1",
            agent: "Housekeeping & Maintenance Agent",
            action: "Created urgent ticket TSK-101",
            status: "ok",
            detail: "Assigned to Paolo Bianchi (Maintenance) with 20-minute SLA deadline.",
            timestamp: minutesAgo(14),
          },
        ],
      },
      {
        id: "MSG-4",
        guestId: "guest-priya",
        role: "guest",
        language: "en",
        content:
          "I'm ready to check out, but can you check the ₹3,780 minibar charge on my folio? I didn't open the aperitivo kit.",
        timestamp: minutesAgo(18),
      },
      {
        id: "MSG-5",
        guestId: "guest-priya",
        role: "assistant",
        language: "en",
        content:
          "I audited Solare Suite's folio (₹2,21,580 including the ₹3,780 disputed line). The sensor event matches the 15:18 housekeeping restock log, so I have flagged FOL-304 as disputed and opened Approval Gate APR-201 to waive ₹3,780 prior to checkout settlement.",
        timestamp: minutesAgo(16),
        approvalIds: ["APR-201"],
        taskIds: ["TSK-102"],
        trace: [
          {
            id: "tr-seed-2",
            agent: "Billing & Checkout Agent",
            action: "Retrieved itemized folio & flagged minibar",
            status: "gated",
            detail: "Opened approval request APR-201 to waive ₹3,780 pending staff sign-off.",
            timestamp: minutesAgo(16),
          },
        ],
      },
    ],
    notifications: [
      {
        id: "NTF-1",
        guestId: "guest-marco",
        channel: "In-App",
        message: "Urgent AC inspection (TSK-101) assigned to Paolo Bianchi · 20-min SLA.",
        timestamp: minutesAgo(14),
        kind: "update",
      },
      {
        id: "NTF-2",
        guestId: "guest-priya",
        channel: "Desk",
        message: "Approval required: Waive ₹3,780 disputed minibar charge (APR-201).",
        timestamp: minutesAgo(16),
        kind: "approval_needed",
      },
    ],
    auditLog: [
      {
        id: "AUD-1",
        timestamp: minutesAgo(18),
        actor: "Billing & Checkout Agent",
        event: "FOLIO_DISPUTE_FLAGGED",
        detail: "FOL-304 (₹3,780) flagged for Solare Suite; APR-201 queued for approval.",
      },
      {
        id: "AUD-2",
        timestamp: minutesAgo(14),
        actor: "Housekeeping & Maintenance Agent",
        event: "TASK_CREATED",
        detail: "TSK-101 (urgent AC repair) assigned to Paolo Bianchi with 20m SLA.",
      },
    ],
  };
}

let cachedState: HotelState | null = null;

export function loadState(): HotelState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as HotelState;
      if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.tasks)) {
        cachedState = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall through to clean seed state if file is unreadable
  }
  cachedState = createSeedState();
  saveState(cachedState);
  return cachedState;
}

export function saveState(state: HotelState): HotelState {
  state.updatedAt = new Date().toISOString();
  cachedState = state;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Keep in-memory state if disk write fails
  }
  return state;
}

export function resetState(): HotelState {
  const fresh = createSeedState();
  saveState(fresh);
  return fresh;
}

export function genId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}
