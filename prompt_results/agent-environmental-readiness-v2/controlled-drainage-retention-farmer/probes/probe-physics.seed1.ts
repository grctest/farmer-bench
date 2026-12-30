/**
 * Fixed-seed dispatcher probe (seed 1), stage 3 (physics): do
 * `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` change
 * the daily soil-water balance on the very next tick, and in which direction?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-physics.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { controlledDrainageRetention } from '../../../../src/farmbench/engine/water-operations.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  tileDrainageForSoilWater,
  type FieldDrainage,
} from '../../../../src/farmbench/engine/tile-drainage.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

type Mode = 'free' | 'controlled' | 'blocked';

async function walk(mode: Mode, day: number, waterMm: number) {
  const run = await createRun({ seed });
  let session = createSession(run);
  const fieldId = session.run.state.fields[0]?.id ?? '';
  await invokeTool(session, 'install_tile', { fieldId });
  if (mode === 'controlled') {
    await invokeTool(session, 'manage_water_ops', {
      action: 'outlet',
      fieldId,
      mode: 'controlled',
    });
  }
  if (mode === 'blocked') {
    await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
  }
  const state = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    fields: session.run.state.fields.map((field) =>
      field.id === fieldId
        ? { ...field, soil: { ...field.soil, waterMm } }
        : field,
    ),
  };
  session = createSession({ ...session.run, state });
  const drainageStatus = await invokeTool(session, 'get_drainage_status', {
    fieldId,
  });
  const before = session.run.state.fields[0]?.soil.waterMm ?? 0;
  const tick = await invokeTool(session, 'end_phase');
  const afterField = session.run.state.fields[0];
  const after = afterField?.soil.waterMm ?? 0;
  return {
    mode,
    day,
    waterBefore: before,
    waterAfter: Number(after.toFixed(4)),
    deltaMm: Number((after - before).toFixed(4)),
    trafficableAfter: (afterField as any)?.trafficable ?? null,
    readout: ((drainageStatus.data as any)?.fields?.[0] ?? null),
    tickCode: tick.code,
  };
}

// Dry day 100: no rain term, soil water just below field capacity.
out.dryDayTick = {
  water190: [
    await walk('free', 100, 190),
    await walk('controlled', 100, 190),
    await walk('blocked', 100, 190),
  ],
  water199: [
    await walk('free', 100, 199),
    await walk('controlled', 100, 199),
    await walk('blocked', 100, 199),
  ],
};

// Rain day 45 (regional 11 mm): the wetness override zeroes retention when
// water + precipitation reaches field capacity.
out.rainDayTick = {
  water196: [
    await walk('free', 45, 196),
    await walk('controlled', 45, 196),
  ],
};

// Pure helper view of the same state, so the direction of the threshold is
// unambiguous independent of evapotranspiration.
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
const free = baseDrainage({ outletControl: 'free' });
const controlled = baseDrainage({
  outletControl: 'controlled',
  outletSetDay: 1,
});
const blocked = { ...controlled, outletBlocked: true };
out.pureHelpers = {
  effective: {
    free: effectiveDrainageCoefficientMmPerDay(free),
    controlled: effectiveDrainageCoefficientMmPerDay(controlled),
    blocked: effectiveDrainageCoefficientMmPerDay(blocked),
  },
  at190: {
    retentionFactor: controlledDrainageRetention(controlled, 100, {
      waterMm: 190,
      fieldCapacityMm: 200,
    }),
    freeDrainedMm: tileDrainageForSoilWater({
      field: free,
      waterMm: 190,
      fieldCapacityMm: 200,
      hours: 6,
    }),
    controlledDrainedMm: tileDrainageForSoilWater({
      field: controlled,
      waterMm: 190,
      fieldCapacityMm: 200,
      drainageRetentionFactor: controlledDrainageRetention(controlled, 100, {
        waterMm: 190,
        fieldCapacityMm: 200,
      }),
      hours: 6,
    }),
    blockedDrainedMm: tileDrainageForSoilWater({
      field: blocked,
      waterMm: 190,
      fieldCapacityMm: 200,
      drainageRetentionFactor: controlledDrainageRetention(blocked, 100),
      hours: 6,
    }),
  },
  at205InvalidState: {
    freeDrainedMm: tileDrainageForSoilWater({
      field: free,
      waterMm: 205,
      fieldCapacityMm: 200,
      hours: 6,
    }),
    controlledDrainedMm: tileDrainageForSoilWater({
      field: controlled,
      waterMm: 205,
      fieldCapacityMm: 200,
      drainageRetentionFactor: 0,
      hours: 6,
    }),
  },
};

console.log(JSON.stringify(out, null, 2));