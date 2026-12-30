/**
 * Fixed-seed dispatcher + pure helper probe (seed 1), stage 2 (retention):
 * does `controlledDrainageRetention` grow with days since the outlet was set,
 * and is the retained share bounded from state?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-retention.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  controlledDrainageRetention,
} from '../../../../src/farmbench/engine/water-operations.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
} from '../../../../src/farmbench/engine/tile-drainage.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const design = 12;
const baseDrainage = (extra: Partial<FieldDrainage>): FieldDrainage => ({
  acres: 40,
  tileInstalled: true,
  tile: {
    spacingM: 15,
    depthM: 1.1,
    drainageCoefficientMmPerDay: design,
    installCostCentsPerAcre: 95000,
  },
  wetSpotFraction: 0.12,
  waterwayFraction: 0.075,
  tileCondition: 1,
  ...extra,
});
const controlled = baseDrainage({
  outletControl: 'controlled',
  outletSetDay: 1,
});
const free = baseDrainage({ outletControl: 'free' });
const blocked = { ...controlled, outletBlocked: true };

// 1) Growth curve and bound across the year.
const curve: Record<string, number> = {};
for (const day of [1, 2, 5, 10, 15, 20, 25, 26, 30, 60, 200, 365]) {
  curve[`day${day}`] = Number(
    controlledDrainageRetention(controlled, day).toFixed(4),
  );
}
let min = 1;
let max = 0;
for (let day = 0; day <= 800; day += 1) {
  const value = controlledDrainageRetention(controlled, day);
  min = Math.min(min, value);
  max = Math.max(max, value);
}
out.retentionCurve = { curve, min, max };

// 2) Wetness override: at/above field capacity retention collapses to 0.
out.wetnessOverride = {
  belowCapacity: controlledDrainageRetention(controlled, 26, {
    waterMm: 199,
    fieldCapacityMm: 200,
  }),
  atCapacity: controlledDrainageRetention(controlled, 26, {
    waterMm: 200,
    fieldCapacityMm: 200,
  }),
  aboveCapacity: controlledDrainageRetention(controlled, 26, {
    waterMm: 205,
    fieldCapacityMm: 200,
  }),
};

// 3) Blocked does not grow: blocking is a separate flat derate.
out.blockedRetention = {
  retention: controlledDrainageRetention(blocked, 26),
  freeRetention: controlledDrainageRetention(free, 26),
  effectiveFree: effectiveDrainageCoefficientMmPerDay(free),
  effectiveControlled: effectiveDrainageCoefficientMmPerDay(controlled),
  effectiveBlocked: effectiveDrainageCoefficientMmPerDay(blocked),
  // The coefficient never takes a current day; compare to what a day-aware
  // retention of 0.6 would imply (12 * (1 - 0.6) = 4.8).
  dayAwareControlledAtDay60: design * (1 - controlledDrainageRetention(controlled, 60)),
};

// 4) Dispatcher readouts at increasing day ages (clock override, no waiting).
const run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
await invokeTool(session, 'install_tile', { fieldId });
await invokeTool(session, 'manage_water_ops', {
  action: 'outlet',
  fieldId,
  mode: 'controlled',
});
const readouts: Array<Record<string, unknown>> = [];
for (const day of [1, 2, 10, 26, 60]) {
  const state = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
  };
  session = createSession({ ...session.run, state });
  const drainage = await invokeTool(session, 'get_drainage_status', { fieldId });
  const fieldStatus = await invokeTool(session, 'get_field_status', { fieldId });
  const row = ((fieldStatus.data as any)?.fields ?? [])[0] ?? {};
  const dr = (drainage.data as any)?.fields?.[0] ?? {};
  readouts.push({
    day,
    retentionPct: dr.retentionPct,
    effectiveDrainageMmPerDay: dr.effectiveDrainageMmPerDay,
    fieldDrainageRetention: row.drainageRetention,
    fieldEffectiveDrainageMmPerDay: row.effectiveDrainageMmPerDay,
  });
}
out.dispatcherReadouts = readouts;

// 5) A fresh field with a blocked outlet but no outlet mode set: retention 0,
// and manage_water_ops status omits the field (filters outletControl !== undefined).
const run2 = await createRun({ seed });
const session2 = createSession(run2);
const fieldId2 = session2.run.state.fields[0]?.id ?? '';
await invokeTool(session2, 'install_tile', { fieldId: fieldId2 });
await invokeTool(session2, 'manage_water_ops', { action: 'block', fieldId: fieldId2 });
out.blockedOnly = {
  drainageStatus: (await invokeTool(session2, 'get_drainage_status', { fieldId: fieldId2 })).data,
  waterOpsStatus: ((await invokeTool(session2, 'manage_water_ops', { action: 'status' })).data as any)?.outlets,
};

console.log(JSON.stringify(out, null, 2));