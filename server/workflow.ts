import type {
  Department,
  FolioItem,
  HotelState,
  MenuItem,
  OperationalTask,
  Reservation,
  RoomInventory,
  StaffMember,
  Vehicle,
} from "./types";

export function checkRoomAvailability(
  rooms: RoomInventory[],
  reservations: Reservation[],
  roomSlug: string,
  checkIn: string,
  checkOut: string,
  guestsCount: number,
): { available: boolean; room?: RoomInventory; reason?: string } {
  const room = rooms.find((r) => r.slug === roomSlug);
  if (!room) {
    return { available: false, reason: `Room "${roomSlug}" was not found in inventory.` };
  }
  if (guestsCount > room.max) {
    return {
      available: false,
      room,
      reason: `${room.name} accommodates up to ${room.max} guests.`,
    };
  }
  if (room.status === "maintenance") {
    return {
      available: false,
      room,
      reason: `${room.name} is temporarily under maintenance.`,
    };
  }
  const hasOverlap = reservations.some(
    (res) =>
      res.roomSlug === roomSlug &&
      res.status === "confirmed" &&
      res.checkIn < checkOut &&
      res.checkOut > checkIn,
  );
  if (hasOverlap) {
    return {
      available: false,
      room,
      reason: `${room.name} already has a confirmed reservation overlapping those dates.`,
    };
  }
  return { available: true, room };
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const ms = Date.parse(checkOut) - Date.parse(checkIn);
  const days = Math.round(ms / 86400000);
  return Number.isFinite(days) && days > 0 ? days : 1;
}

export function findAvailableUpgradeRooms(
  rooms: RoomInventory[],
  currentRoomSlug: string | null,
  guestsCount: number,
): RoomInventory[] {
  const current = rooms.find((r) => r.slug === currentRoomSlug);
  const minRate = current ? current.rate : 0;
  return rooms
    .filter(
      (r) =>
        r.slug !== currentRoomSlug &&
        r.status === "available" &&
        r.max >= guestsCount,
    )
    .sort((a, b) => {
      const aUpgrade = a.rate >= minRate ? 0 : 1;
      const bUpgrade = b.rate >= minRate ? 0 : 1;
      if (aUpgrade !== bUpgrade) return aUpgrade - bUpgrade;
      return a.rate - b.rate;
    });
}

export function matchDietaryMenuItems(
  menu: MenuItem[],
  dietaryTags: string[],
  lateNightOnly = false,
): MenuItem[] {
  const normalizedTags = dietaryTags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  return menu.filter((item) => {
    if (!item.available) return false;
    if (lateNightOnly && !item.lateNight) return false;
    if (normalizedTags.length === 0) return true;
    const itemTags = item.dietary.map((d) => d.toLowerCase());
    return normalizedTags.every((tag) => itemTags.includes(tag));
  });
}

export function pickAvailableStaff(
  staff: StaffMember[],
  department: Department,
): StaffMember | null {
  return (
    staff.find((s) => s.department === department && s.available) ??
    staff.find((s) => s.department === department) ??
    null
  );
}

export function pickAvailableVehicle(
  vehicles: Vehicle[],
  passengers: number,
): Vehicle | null {
  return (
    vehicles
      .filter((v) => v.available && v.capacity >= passengers)
      .sort((a, b) => a.rateToAirport - b.rateToAirport)[0] ?? null
  );
}

export function computeFolioTotals(folio: FolioItem[]): {
  postedTotal: number;
  disputedTotal: number;
  waivedTotal: number;
  pendingTotal: number;
  netBalance: number;
} {
  let postedTotal = 0;
  let disputedTotal = 0;
  let waivedTotal = 0;
  let pendingTotal = 0;
  for (const line of folio) {
    if (line.status === "posted") postedTotal += line.amount;
    else if (line.status === "disputed") disputedTotal += line.amount;
    else if (line.status === "waived") waivedTotal += line.amount;
    else if (line.status === "pending_approval") pendingTotal += line.amount;
  }
  return {
    postedTotal: roundMoney(postedTotal),
    disputedTotal: roundMoney(disputedTotal),
    waivedTotal: roundMoney(waivedTotal),
    pendingTotal: roundMoney(pendingTotal),
    netBalance: roundMoney(postedTotal + disputedTotal),
  };
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function evaluateSlaStatus(
  task: OperationalTask,
  nowMs = Date.now(),
): {
  remainingMinutes: number;
  breached: boolean;
  atRisk: boolean;
} {
  if (task.status === "completed") {
    return { remainingMinutes: 0, breached: false, atRisk: false };
  }
  const deadlineMs = Date.parse(task.slaDeadline);
  const remainingMinutes = Math.round((deadlineMs - nowMs) / 60000);
  return {
    remainingMinutes,
    breached: remainingMinutes <= 0,
    atRisk: remainingMinutes > 0 && remainingMinutes <= 15,
  };
}

export function detectTaskConflict(
  existingTasks: OperationalTask[],
  guestId: string,
  department: Department,
  title: string,
): OperationalTask | null {
  const norm = title.trim().toLowerCase();
  return (
    existingTasks.find(
      (t) =>
        t.guestId === guestId &&
        t.department === department &&
        t.status !== "completed" &&
        (t.title.trim().toLowerCase() === norm ||
          (norm.includes("air-conditioning") &&
            t.title.toLowerCase().includes("air-conditioning")) ||
          (norm.includes("ac") && t.title.toLowerCase().includes("ac "))),
    ) ?? null
  );
}

export function canExecuteTask(
  task: OperationalTask,
  allTasks: OperationalTask[],
): { ready: boolean; blockingIds: string[] } {
  if (!task.dependsOn || task.dependsOn.length === 0) {
    return { ready: true, blockingIds: [] };
  }
  const blockingIds = task.dependsOn.filter((depId) => {
    const dep = allTasks.find((t) => t.id === depId);
    return !dep || dep.status !== "completed";
  });
  return { ready: blockingIds.length === 0, blockingIds };
}

export function computeOpsMetrics(state: HotelState, nowMs = Date.now()) {
  const activeGuests = state.guests.filter((g) => g.status !== "checked_out").length;
  const openTasks = state.tasks.filter((t) => t.status !== "completed");
  const blockedTasks = state.tasks.filter(
    (t) => t.status === "blocked" || t.status === "failed",
  ).length;
  const completedTasks = state.tasks.filter((t) => t.status === "completed").length;
  const pendingApprovals = state.approvals.filter((a) => a.status === "pending").length;
  const slaBreaches = openTasks.filter(
    (t) => evaluateSlaStatus(t, nowMs).breached,
  ).length;
  const completionRate =
    state.tasks.length === 0
      ? 100
      : Math.round((completedTasks / state.tasks.length) * 100);
  const occupiedRooms = state.rooms.filter((r) => r.status === "occupied").length;
  const availableRooms = state.rooms.filter((r) => r.status === "available").length;

  return {
    activeGuests,
    pendingRequests: openTasks.length,
    blockedTasks,
    completedTasks,
    totalTasks: state.tasks.length,
    pendingApprovals,
    slaBreaches,
    completionRate,
    occupiedRooms,
    availableRooms,
  };
}
