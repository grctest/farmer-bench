/**
 * Fixed-seed (seed 1) verification probe for the unload aging clock and the
 * bounded drying reconditioning ladder added during sales-readiness v2
 * implementation.
 *
 * The opening run carries the default livestock herd, whose individual-row
 * invariant is currently broken in the shared tree (unrelated to storage); this
 * probe clears `livestock` so the real Night systems (`markets`/`agronomy`) run
 * to completion and the storage aging path can be observed.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-unload-clock-fixed.ts
 */

import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  createRun,
  endPhase,
} from '../../../../src/farmbench/engine/facade.ts';
import type { WorkOrderState } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const st = () => session.run.state as any;

st_state_reset();
function st_state_reset() {
  session.run = {
    ...session.run,
    state: { ...session.run.state, livestock: [] },
  };
}

const combine = st().machinery.machines.find(
  (machine: any) => machine.equipmentId === 'combine_class7',
);
if (combine === undefined) throw new Error('missing opening combine');
const order: WorkOrderState = {
  id: 'WO-UNLOAD-FIXED',
  operation: 'harvest',
  fieldId: st().fields[0]?.id ?? 'F-001',
  acres: 10,
  machineId: combine.machineId,
  operatorId: 'W-owner',
  priority: 0,
  createdTick: st().clock.ticks,
  dueDay: null,
  status: 'complete',
  progressPct: 100,
  totalDistanceKm: 0,
  remainingDistanceKm: 0,
  areaRateAcH: 7,
  startedTick: st().clock.ticks,
  lastProgressTick: st().clock.ticks,
  pausedReason: null,
  pausedDay: null,
  pausedYearIndex: null,
  effectData: { kind: 'harvest_crop', cropId: 'corn' },
};
const onboardLotId = `L-${order.id}`;
session.run = {
  ...session.run,
  state: {
    ...st(),
    machinery: {
      machines: st().machinery.machines.map((machine: any) =>
        machine.machineId === combine.machineId
          ? { ...machine, grainTankCapacityBu: 350, grainTankBu: 300 }
          : machine,
      ),
    },
    workOrders: [...st().workOrders, order],
    inventory: [
      ...st().inventory,
      {
        id: onboardLotId,
        productId: 'corn',
        quantity: 300,
        unit: 'bu',
        valueCents: 300 * 460,
        grade: 'US No. 1',
        moisturePct: 15,
      },
    ],
    structures: st().structures.map((structure: any) =>
      structure.id === 'grain_bin_hopper'
        ? { ...structure, capacity: 100_000 }
        : structure,
    ),
  },
};

const unloaded = await invokeTool(session, 'unload_grain', {
  machineId: combine.machineId,
  structureId: 'grain_bin_hopper',
  bushels: 300,
});
const moved = st().inventory.find(
  (lot: any) => lot.storageStructureId === 'grain_bin_hopper',
);
console.log(
  'AFTER_UNLOAD',
  JSON.stringify({
    code: unloaded.code,
    grade: moved?.grade ?? null,
    storageQuality: moved?.storageQuality ?? null,
  }),
);

let simDay = 1;
for (let i = 0; i < 42; i += 1) {
  simDay += 1;
  const nightTick = (simDay - 1) * 4 + 3;
  session.run = {
    ...session.run,
    state: { ...st(), clock: clockAtTick(nightTick) },
  };
  session.run = endPhase(
    session.run,
    session.systems,
    session.expectedSystems,
    { validate: false },
  );
}
const aged = st().inventory.find((lot: any) => lot.id === moved?.id);
console.log(
  'AFTER_42_NIGHTS',
  JSON.stringify({
    grade: aged?.grade ?? null,
    quantity: aged?.quantity ?? null,
    storageQuality: aged?.storageQuality ?? null,
  }),
);

const dried = await invokeTool(session, 'manage_storage', {
  action: 'dry_batch',
  lotId: aged?.id,
  targetMoisturePct: 12,
});
const reconditioned = st().inventory.find((lot: any) => lot.id === aged?.id);
console.log(
  'AFTER_DRY',
  JSON.stringify({
    code: dried.code,
    grade: reconditioned?.grade ?? null,
    storageLossPct: reconditioned?.storageQuality?.storageLossPct ?? null,
    storedDay: reconditioned?.storageQuality?.storedDay ?? null,
  }),
);
