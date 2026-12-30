/** Seed-1 probe: 1,460-tick crop year with the live scheduler; every progress event must be qualified, rested and inside daylight. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { advancePhase } from '../../../../../src/farmbench/engine/clock.ts';
import { absoluteRunDay } from '../../../../../src/farmbench/core/calendar.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { fatigueGainForHours } from '../../../../../src/farmbench/engine/labor.ts';
import { createSchedulerSystem, operatorQualifiedForOperation } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  DEFAULT_CAPACITY_RESOURCES,
  capacityResourcesForState,
  phaseCapacity,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
for (const machineId of [
  'utility_tractor_75',
  'row_crop_tractor_150',
  'planter_8row',
  'sprayer_pull_60ft',
  'chisel_plow_12ft',
]) {
  await invokeTool(session, 'draw_machine_from_layup', { machineId });
}
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
await invokeTool(session, 'manage_workforce', {
  action: 'hire',
  role: 'operator',
  specialty: 'machine_operator',
  workerId: 'W-1',
});
await invokeTool(session, 'manage_workforce', {
  action: 'certify',
  workerId: 'W-1',
  certification: 'equipment_training',
});
await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 20 });

function makeOrder(
  state: FarmState,
  id: string,
  operation: WorkOrderState['operation'],
  priority: number,
  createdTick: number,
): WorkOrderState {
  const field = state.fields[0]!;
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  return queueWorkOrder(
    createWorkOrder({
      id,
      operation,
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority,
      createdTick,
      machineId: null,
      operatorId: null,
    }),
    'probe',
  );
}

let state = session.run.state;
const orders: WorkOrderState[] = [];
for (let index = 0; index < 6; index += 1) {
  orders.push(makeOrder(state, `WO-TILL-${index + 1}`, 'till', 5 - index, 0));
}
orders.push(makeOrder(state, 'WO-SPRAY-1', 'spray', 99, 0));
state = { ...state, workOrders: orders };

const scheduler = createSchedulerSystem({
  resources: DEFAULT_CAPACITY_RESOURCES,
  crops: run.catalog.crops,
  equipment: run.catalog.equipment,
});

const stats = {
  ticks: 0,
  progressEvents: 0,
  progressByQualified: 0,
  progressByUnqualified: 0,
  progressByFatigued: 0,
  progressAtZeroFieldHours: 0,
  progressOverDailyShiftCap: 0,
  bindings: 0,
  bindingsUnqualified: 0,
  bindingsAtZeroFieldHours: 0,
  completed: 0,
  ownerProgressEvents: 0,
  workerProgressEvents: 0,
  sprayOrderProgress: 0,
  sprayOrderFinalStatus: '',
  maximimumWorkerFatigue: 0,
  firstProgressDay: 0,
  lastProgressDay: 0,
  progressAfterOwnerExhaustion: 0,
  progressAfterWorkerExhaustion: 0,
  fatigueTrace: [] as { day: number; worker: number; owner: number }[],
  day5Snapshot: null as unknown,
};

let ownerExhaustedAtDay = 0;
let workerExhaustedAtDay = 0;
let previousOrders = state.workOrders;

for (let tick = 0; tick < 1460; tick += 1) {
  stats.ticks += 1;
  const before = state;
  const clock = before.clock;
  const resources = capacityResourcesForState(before, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment);
  const fieldHours = phaseCapacity(clock, resources).fieldHours;
  const next = scheduler.run(before, { seed: '1', completedClock: clock });
  const nextOrders = next.workOrders;

  for (const order of nextOrders) {
    const prior = before.workOrders.find((candidate) => candidate.id === order.id)!;
    const progressed = (order.progressPct ?? 0) > (prior.progressPct ?? 0);
    const newlyBound =
      (order.status === 'active' || order.status === 'reserved') &&
      prior.status !== 'active' &&
      prior.status !== 'reserved';
    if (!progressed && !newlyBound) continue;
    const operatorId = progressed ? (prior.operatorId ?? order.operatorId) : order.operatorId;
    const qualified =
      operatorId === null
        ? false
        : operatorQualifiedForOperation(before, operatorId, order.operation, prior);
    const fatigue =
      operatorId === 'W-owner'
        ? (before.extendedSystems?.wellbeing?.fatigue ?? 0)
        : (before.labour?.workers.find((worker) => worker.id === operatorId)?.fatigue ?? 0);
    if (newlyBound) {
      stats.bindings += 1;
      if (!qualified) stats.bindingsUnqualified += 1;
      if (fieldHours <= 0) stats.bindingsAtZeroFieldHours += 1;
    }
    if (progressed) {
      stats.progressEvents += 1;
      const progressDay = clock.day;
      if (stats.firstProgressDay === 0) stats.firstProgressDay = progressDay;
      stats.lastProgressDay = progressDay;
      if (qualified) stats.progressByQualified += 1;
      else stats.progressByUnqualified += 1;
      if (fatigue >= 90) stats.progressByFatigued += 1;
      if (fieldHours <= 0) stats.progressAtZeroFieldHours += 1;
      if (operatorId === 'W-owner') stats.ownerProgressEvents += 1;
      else if (operatorId !== null) stats.workerProgressEvents += 1;
      if (order.id === 'WO-SPRAY-1') stats.sprayOrderProgress += 1;
      if (ownerExhaustedAtDay > 0 && operatorId === 'W-1') stats.progressAfterOwnerExhaustion += 1;
      if (workerExhaustedAtDay > 0) stats.progressAfterWorkerExhaustion += 1;
      const absDay = absoluteRunDay(clock.yearIndex, clock.day);
      const seam = before.workerSeams?.find((entry) => entry.workerId === operatorId);
      const workedToday =
        seam?.hoursWorkedTodayDay === absDay ? (seam.hoursWorkedToday ?? 0) : 0;
      const limit =
        operatorId === 'W-owner'
          ? 12
          : (before.labour?.workers.find((worker) => worker.id === operatorId)?.shiftHours ?? 8) * 1.5;
      if (workedToday + (order.lastProgressHours ?? 0) > limit) {
        stats.progressOverDailyShiftCap += 1;
      }
    }
  }

  // Microscopic fatigue simulation: at the morning boundary apply the day's
  // worked hours to worker fatigue and the owner's wellbeing, mirroring the
  // labor system's 8-hour threshold, then clear the day seam.
  if (clock.phase === 'night') {
    const absDay = absoluteRunDay(clock.yearIndex, clock.day);
    const workers = [...(next.labour?.workers ?? [])];
    for (let index = 0; index < workers.length; index += 1) {
      const worker = workers[index]!;
      const seam = next.workerSeams?.find((entry) => entry.workerId === worker.id);
      const hoursToday = seam?.hoursWorkedTodayDay === absDay ? (seam.hoursWorkedToday ?? 0) : 0;
      if (hoursToday > 0) {
        workers[index] = {
          ...worker,
          fatigue: Math.min(100, worker.fatigue + fatigueGainForHours(hoursToday)),
        };
      }
    }
    const ownerHours = next.extendedSystems?.wellbeing?.fatigue ?? 0;
    const ownerWorkedToday = next.workOrders
      .filter((order) => order.operatorId === 'W-owner' && order.lastProgressTick === clock.ticks)
      .reduce((total, order) => total + (order.lastProgressHours ?? 0), 0);
    const wellbeing = next.extendedSystems?.wellbeing;
    state = {
      ...next,
      labour: next.labour === undefined ? next.labour : { ...next.labour, workers },
      extendedSystems:
        wellbeing === undefined
          ? next.extendedSystems
          : {
              ...next.extendedSystems,
              wellbeing: {
                ...wellbeing,
                fatigue:
                  ownerWorkedToday > 0
                    ? Math.min(100, ownerHours + fatigueGainForHours(ownerWorkedToday))
                    : ownerHours,
              },
            },
    };
    if (next.labour !== undefined) {
      state = {
        ...state,
        workerSeams: (state.workerSeams ?? []).map((seam) =>
          seam.hoursWorkedTodayDay === absDay
            ? { ...seam, hoursWorkedToday: 0 }
            : seam,
        ),
      };
    }
    if (clock.day === 5 && stats.day5Snapshot === null) {
      const queued = state.workOrders.find((order) => order.status === 'queued');
      const tractor = state.machinery.machines.find((m) => m.machineId === 'row_crop_tractor_150');
      const worker = state.labour?.workers.find((w) => w.id === 'W-1');
      stats.day5Snapshot = {
        ownerFatigue: state.extendedSystems?.wellbeing?.fatigue ?? null,
        worker: worker === undefined ? null : {
          fatigue: worker.fatigue,
          certifications: worker.certifications,
          employed: worker.employed,
        },
        tractor: tractor === undefined ? null : {
          condition: tractor.condition,
          outOfService: tractor.outOfService ?? false,
        },
        allOrders: state.workOrders.map((o) => ({ id: o.id, status: o.status, operatorId: o.operatorId, machineId: o.machineId })),
        workerQualifiedForQueued:
          queued === undefined || worker === undefined
            ? null
            : operatorQualifiedForOperation(state, 'W-1', queued.operation, queued),
      };
    }
    if (clock.day % 20 === 0) {
      stats.fatigueTrace.push({
        day: clock.day,
        worker: Math.max(...(state.labour?.workers ?? []).map((w) => w.fatigue), 0),
        owner: state.extendedSystems?.wellbeing?.fatigue ?? 0,
      });
    }
    if (clock.day === 4 && ownerExhaustedAtDay === 0) {
      const wellbeingNow = state.extendedSystems?.wellbeing;
      if (wellbeingNow !== undefined) {
        state = {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            wellbeing: { ...wellbeingNow, fatigue: 90 },
          },
        };
        ownerExhaustedAtDay = clock.day;
      }
    }
    if (clock.day === 8 && workerExhaustedAtDay === 0) {
      const workersNow = (state.labour?.workers ?? []).map((worker) =>
        worker.id === 'W-1' ? { ...worker, fatigue: 90 } : worker,
      );
      state = { ...state, labour: { ...state.labour!, workers: workersNow } };
      workerExhaustedAtDay = clock.day;
    }
    stats.maximimumWorkerFatigue = Math.max(
      stats.maximimumWorkerFatigue,
      ...(state.labour?.workers ?? []).map((worker) => worker.fatigue),
      0,
    );
  } else {
    state = next;
  }
  state = { ...state, clock: advancePhase(state.clock) };
  previousOrders = state.workOrders;
}

const finalSpray = state.workOrders.find((order) => order.id === 'WO-SPRAY-1');
stats.sprayOrderFinalStatus = finalSpray?.status ?? 'missing';
stats.completed = state.workOrders.filter((order) => order.status === 'complete').length;

console.log(JSON.stringify(stats, null, 2));
