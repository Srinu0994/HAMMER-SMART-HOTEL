import test from "node:test";
import assert from "node:assert/strict";
import { createSeedState } from "./hotelStore";
import {
  canExecuteTask,
  checkRoomAvailability,
  computeFolioTotals,
  computeOpsMetrics,
  detectTaskConflict,
  evaluateSlaStatus,
  findAvailableUpgradeRooms,
  matchDietaryMenuItems,
  pickAvailableStaff,
  pickAvailableVehicle,
} from "./workflow";

test("checkRoomAvailability honors capacity, maintenance, and overlap", () => {
  const state = createSeedState();
  const ok = checkRoomAvailability(
    state.rooms,
    state.reservations,
    "limone",
    "2027-01-10",
    "2027-01-12",
    2,
  );
  assert.equal(ok.available, true);

  const tooMany = checkRoomAvailability(
    state.rooms,
    state.reservations,
    "limone",
    "2027-01-10",
    "2027-01-12",
    4,
  );
  assert.equal(tooMany.available, false);

  const overlap = checkRoomAvailability(
    state.rooms,
    state.reservations,
    "onda",
    state.guests[1].checkIn,
    state.guests[1].checkOut,
    2,
  );
  assert.equal(overlap.available, false);
});

test("findAvailableUpgradeRooms returns available suites >= current rate", () => {
  const state = createSeedState();
  const upgrades = findAvailableUpgradeRooms(state.rooms, "onda", 2);
  assert.ok(upgrades.length > 0);
  assert.equal(upgrades[0].slug, "rosa");
  assert.ok(upgrades.every((r) => r.status === "available" && r.max >= 2));
});

test("matchDietaryMenuItems excludes unavailable and non-matching dishes", () => {
  const state = createSeedState();
  const vegLate = matchDietaryMenuItems(state.menu, ["vegetarian"], true);
  assert.ok(vegLate.some((i) => i.id === "menu-trofie"));
  assert.ok(!vegLate.some((i) => i.id === "menu-tiramisu")); // sold out
  assert.ok(!vegLate.some((i) => i.id === "menu-bream")); // not vegetarian / not late night
});

test("pickAvailableStaff and pickAvailableVehicle assign valid resources", () => {
  const state = createSeedState();
  const staff = pickAvailableStaff(state.staff, "Maintenance");
  assert.equal(staff?.name, "Paolo Bianchi");

  const vehicle = pickAvailableVehicle(state.vehicles, 4);
  assert.equal(vehicle?.id, "veh-vclass");
});

test("computeFolioTotals tracks posted, disputed, and net balances", () => {
  const state = createSeedState();
  const priyaFolio = state.folio.filter((f) => f.guestId === "guest-priya");
  const totals = computeFolioTotals(priyaFolio);
  assert.equal(totals.postedTotal, 217800);
  assert.equal(totals.disputedTotal, 3780);
  assert.equal(totals.netBalance, 221580);
});

test("detectTaskConflict flags duplicate open requests for same guest and department", () => {
  const state = createSeedState();
  const conflict = detectTaskConflict(
    state.tasks,
    "guest-marco",
    "Maintenance",
    "Air-conditioning not cooling",
  );
  assert.equal(conflict?.id, "TSK-101");
});

test("evaluateSlaStatus detects breached and at-risk timers", () => {
  const state = createSeedState();
  const acTask = state.tasks.find((t) => t.id === "TSK-101")!;
  const afterBreach = Date.parse(acTask.slaDeadline) + 60000;
  const status = evaluateSlaStatus(acTask, afterBreach);
  assert.equal(status.breached, true);
  assert.equal(status.remainingMinutes, -1);
});

test("canExecuteTask enforces dependency gating", () => {
  const state = createSeedState();
  const dependent = {
    ...state.tasks[0],
    id: "TSK-DEP",
    dependsOn: ["TSK-101"],
  };
  const blocked = canExecuteTask(dependent, state.tasks);
  assert.equal(blocked.ready, false);
  assert.deepEqual(blocked.blockingIds, ["TSK-101"]);

  const completedOnly = canExecuteTask(
    { ...dependent, dependsOn: ["TSK-103"] },
    state.tasks,
  );
  assert.equal(completedOnly.ready, true);
});

test("computeOpsMetrics returns coherent dashboard KPIs", () => {
  const state = createSeedState();
  const metrics = computeOpsMetrics(state);
  assert.equal(metrics.activeGuests, 4);
  assert.equal(metrics.pendingApprovals, 1);
  assert.equal(metrics.completedTasks, 1);
  assert.equal(metrics.totalTasks, 4);
  assert.equal(metrics.completionRate, 25);
});
