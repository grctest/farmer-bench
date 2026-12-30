/**
 * Probe 03 — per-zone plant and advance on seed 1.
 * Plants both zones through plant_field, then drives four live phase ticks and
 * the direct `advanceAllZones` helper to check every planted zone advances
 * exactly once per tick with no skips and no double-steps.
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/probe-03-plant-advance.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { advanceAllZones } from '../../../../../src/farmbench/engine/crop-zones.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const field = run.state.fields[0]!;
const zoneIds = (field.zones ?? []).map((zone) => zone.id);
const seedUnits = 33_500 * field.acres * 2;
const staged: FarmState = {
  ...run.state,
  clock: { yearIndex: 0, day: 120, phase: 'morning', ticks: 119 * 4 },
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-PROBE-SEED-CORN',
      productId: 'seed-corn',
      quantity: seedUnits,
      unit: 'seeds',
      valueCents: seedUnits,
    },
  ],
};
const session = createSession({ ...run, state: staged });
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * field.acres,
  zones: zoneIds,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const plannedZones = (plant.data as any)?.zoneResults ?? null;
const bookedZones = (plant.data as any)?.zones ?? null;
const workOrderId = (plant.data as any)?.id ?? null;
let phasesRun = 0;
for (let i = 0; i < 16; i += 1) {
  await invokeTool(session, 'end_phase', {});
  phasesRun += 1;
  if (
    session.run.state.workOrders.some(
      (order) =>
        order.id === workOrderId && order.status === 'complete',
    )
  ) {
    break;
  }
}
const stateAfterPlant = session.run.state;
const plantedZones = (stateAfterPlant.fields[0]!.zones ?? []).map((zone) => ({
  zoneId: zone.id,
  cropId: zone.cropStand?.cropId ?? null,
  stage: zone.cropStand?.stage ?? null,
  standStatus: zone.standStatus ?? null,
  gdd: zone.cropStand?.gddAccrued ?? null,
  gddTarget: zone.cropStand?.gddTarget ?? null,
  yieldPotentialPerAcre: zone.cropStand?.yieldPotentialPerAcre ?? null,
}));

const phaseTrace: Array<{
  phase: string;
  day: number;
  endPhaseCode: string;
  roundsLeft: number;
  gddByZone: Record<string, number>;
  deltaByZone: Record<string, number>;
}> = [];
let previous: Record<string, number> = Object.fromEntries(
  (stateAfterPlant.fields[0]!.zones ?? []).map((zone) => [
    zone.id,
    zone.cropStand?.gddAccrued ?? 0,
  ]),
);
for (let i = 0; i < 4; i += 1) {
  const beforeClock = { ...session.run.state.clock };
  let endPhase = await invokeTool(session, 'end_phase', {});
  let leftReflection = false;
  if (endPhase.code === 'PHASE_NOT_ALLOWED') {
    await invokeTool(session, 'end_day', {});
    leftReflection = true;
    endPhase = await invokeTool(session, 'end_phase', {});
  }
  const nowZones = session.run.state.fields[0]!.zones ?? [];
  const gddByZone: Record<string, number> = {};
  const deltaByZone: Record<string, number> = {};
  for (const zone of nowZones) {
    const gdd = zone.cropStand?.gddAccrued ?? 0;
    gddByZone[zone.id] = gdd;
    deltaByZone[zone.id] = gdd - (previous[zone.id] ?? 0);
  }
  phaseTrace.push({
    phase: beforeClock.phase,
    day: beforeClock.day,
    endPhaseCode: endPhase.code,
    leftReflection,
    roundsLeft: endPhase.roundsLeft ?? -1,
    gddByZone,
    deltaByZone,
  });
  previous = gddByZone;
}

// Direct helper check: one planted zone, one fallow zone.
const directInput = {
  day: 121,
  yearIndex: 0,
  phase: 'morning' as const,
  tMinC: 12,
  tMaxC: 26,
  gddScale: 0.25,
};
const liveZones = session.run.state.fields[0]!.zones ?? [];
const directBefore = liveZones.map((zone) => ({
  zoneId: zone.id,
  gdd: zone.cropStand?.gddAccrued ?? null,
  stage: zone.cropStand?.stage ?? null,
}));
const withFallow = liveZones.map((zone, index) =>
  index === 1
    ? { ...zone, cropStand: undefined, standStatus: 'fallow' as const }
    : zone,
);
const directAfter = advanceAllZones(withFallow, directInput);

const out = {
  seed,
  fieldId: field.id,
  plant: {
    code: plant.code,
    workOrderId,
    plannedZones,
    bookedZones,
    phasesRun,
    completed: session.run.state.workOrders.find(
      (order) => order.id === workOrderId,
    )?.status,
    plantedZones,
  },
  phaseTrace,
  directAdvanceAllZones: {
    before: directBefore,
    after: directAfter.map((zone) => ({
      zoneId: zone.id,
      gdd: zone.cropStand?.gddAccrued ?? null,
      stage: zone.cropStand?.stage ?? null,
    })),
  },
};
console.log(JSON.stringify(out, null, 2));
