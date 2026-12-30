/**
 * Fixed-seed probe 4 — hail swath, thermal delta, drift exposure and
 * settlement (seed 1).
 *  - Drives a pinned hail event through the live grid tick and measures the
 *    per-cell `qDay` debit inside vs outside the seeded swath band.
 *  - Shows the temperature delta feeding `heatStressFactor` and per-cell GDD.
 *  - Shows `driftExposure01` is consumed only via `sprayDepositCell` and only
 *    bites when the deposit exceeds 1.5× label.
 * Run: bun prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer/probes/probe-04-hail-thermal-drift-outcomes.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyGridTickToState,
  gridEntryFor,
  gridQualityFactorFor,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  cellDelta,
  cellWeatherInputs,
  hailSwathForDay,
} from '../../../../../src/farmbench/engine/spatial/weather-field.ts';
import { sprayDepositCell } from '../../../../../src/farmbench/engine/spatial/kernels.ts';
import { heatStressFactor } from '../../../../../src/farmbench/engine/yield.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const seeded = {
  ...run,
  state: {
    ...run.state,
    clock: { yearIndex: 0, day: 119, phase: 'morning' as const, ticks: 118 * 4 },
  },
};
const session = createSession(seeded);
const state = () => session.run.state;
const call = (name: string, args: any) => invokeTool(session, name, args);
async function step() {
  const result = await invokeTool(session, 'end_phase', {});
  if (
    result.code === 'PHASE_NOT_ALLOWED' &&
    (result.data as any)?.phase === 'reflection'
  ) {
    return invokeTool(session, 'end_day', {});
  }
  return result;
}

// Plant corn so the grid closes a real q_day.
await call('order_input', { product: 'seed-corn', quantity: 1340000 });
await call('advance_one_day', {});
await call('configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
await call('plant_field', {
  fieldId: 'F-001',
  crop_id: 'corn',
  seed_units: 1206000,
  machineId: 'row_crop_tractor_150',
  operator: 'W-owner',
});
for (let i = 0; i < 4; i += 1) await step();

session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 0, day: 178, phase: 'morning' as const, ticks: 177 * 4 },
  },
};
for (let i = 0; i < 4; i += 1) await step();

const entry = gridEntryFor(seed, 'F-001', session.gridWorld);
if (entry === undefined) throw new Error('live grid entry missing');
const cols = entry.field.grid.cols;
const row = 100;
const qBefore = Array.from(entry.field.qDay);
const beforeQuality = state().gridQuality?.fields?.['F-001'] ?? null;

// Pin a hail event active at the current tick, mark every chunk dirty and run
// the live Night slice + close.
const clock = { ...state().clock, day: 178, phase: 'night' as const, ticks: 177 * 4 + 3 };
entry.dirty.markAll();
const hailEvent = {
  id: 'E-PROBE-HAIL-1',
  eventId: 'hail',
  name: 'Hail (probe)',
  day: 178,
  yearIndex: 0,
  phase: 'morning' as const,
  startTick: clock.ticks,
  expiresAtTick: clock.ticks + 4,
  severity: 'high' as const,
  affectedSystems: ['crops'],
};
const hailed = applyGridTickToState(
  { ...state(), events: [...state().events, hailEvent] },
  seed,
  clock,
  { world: session.gridWorld },
);
const qAfter = Array.from(entry.field.qDay);
const afterQuality = hailed.gridQuality?.fields?.['F-001'] ?? null;

const swath = hailSwathForDay(seed, 'F-001', 178, 1, 123);
const swathDelta = (col: number) =>
  cellDelta(entry.field.grid, 0, row * cols + col, seed, 178, 'night', swath, 9.9, {
    isWetDay: true,
    convectiveCellIntensity: 0.958,
    windDirectionDeg: 123,
  });
const columns = [0, 25, 50, 75, 100, 125, 150, 175, 199];
const hailSamples = columns.map((col) => {
  const index = row * cols + col;
  const delta = swathDelta(col);
  return {
    col,
    hailSwath01: Math.round(delta.hailSwath01 * 1000) / 1000,
    qDayBefore: Math.round((qBefore[index] ?? 0) * 1000) / 1000,
    qDayAfterHail: Math.round((qAfter[index] ?? 0) * 1000) / 1000,
    qDayDrop:
      Math.round(((qBefore[index] ?? 0) - (qAfter[index] ?? 0)) * 10000) /
      10000,
  };
});

const centerCol = Math.round(
  Math.max(0, Math.min(1, swath.centreU)) * (cols - 1),
);
const centerIndex = row * cols + centerCol;
const factorCenter = gridQualityFactorFor(hailed, 'F-001', 'Z-01');

// Thermal delta → heat stress on a hot day (upperTemp 32 °C for corn).
const hotDay = { tMinC: 24, tMaxC: 33.2 };
const tempDeltaProbe = [-1, 0, 1].map((deltaC) => {
  const inputs = cellWeatherInputs(0, hotDay.tMinC, hotDay.tMaxC, {
    tempDeltaC: deltaC,
    precipFactor: 1,
    hailSwath01: 0,
    driftExposure01: 0,
  });
  return {
    tempDeltaC: deltaC,
    tMaxC: inputs.tMaxC,
    heatStress: Math.round(heatStressFactor(inputs.tMaxC, 32) * 1000) / 1000,
    gddTick:
      Math.round(((inputs.tMinC + inputs.tMaxC) / 2 - 10) * 250) / 1000,
  };
});

// Drift exposure is only consumed as `driftRetention = 1 - driftExposure01`
// inside `sprayDepositCell`. Compare label-rate vs over-label deposits.
const driftSamples = [
  { label: 'in-band cell, 1.0x label', rate: 1.0, drift: 0.08 },
  { label: 'in-band cell, 2.0x label', rate: 2.0, drift: 0.08 },
  { label: 'no-drift cell, 2.0x label', rate: 2.0, drift: 0 },
].map((rowSpec) => {
  const withDrift = sprayDepositCell({
    rateVsLabel: rowSpec.rate,
    nozzleCoverage: 1,
    driftRetention: 1 - rowSpec.drift,
  });
  const noDrift = sprayDepositCell({
    rateVsLabel: rowSpec.rate,
    nozzleCoverage: 1,
    driftRetention: 1,
  });
  return {
    label: rowSpec.label,
    deposit: Math.round(withDrift.deposit * 1000) / 1000,
    damageWithDrift: Math.round(withDrift.damage * 1000) / 1000,
    damageWithoutDrift: Math.round(noDrift.damage * 1000) / 1000,
    physicalQualityWithDrift: Math.round((1 - withDrift.damage) * 1000) / 1000,
  };
});

console.log(
  JSON.stringify(
    {
      seed,
      dayOfHail: 178,
      swath: {
        active: swath.active,
        centreU: Math.round(swath.centreU * 1000) / 1000,
        halfWidthU: Math.round(swath.halfWidthU * 1000) / 1000,
        peak: Math.round(swath.peak * 1000) / 1000,
      },
      hailSamples,
      qDayRangeBefore: [Math.min(...qBefore), Math.max(...qBefore)].map(
        (value) => Math.round(value * 1000) / 1000,
      ),
      qDayRangeAfter: [Math.min(...qAfter), Math.max(...qAfter)].map(
        (value) => Math.round(value * 1000) / 1000,
      ),
      centerCell: {
        column: centerCol,
        index: centerIndex,
        qDayAfter: Math.round((qAfter[centerIndex] ?? 0) * 1000) / 1000,
        zoneQualityFactor: Math.round(factorCenter * 1000) / 1000,
      },
      qualityBefore: beforeQuality,
      qualityAfter: afterQuality,
      thermalTempDeltaProbe: tempDeltaProbe,
      driftConsumptionProbe: driftSamples,
    },
    null,
    2,
  ),
);