/**
 * Fixed-seed probe for the manure-storage-weather farmer lens (prompt 59):
 * stage 4 compost gates — finished compost passes setback and winter gates and
 * only a state-issued variance lifts the winter cut; a caller boolean cannot.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-compost-gates.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  advanceManureStorageNight,
  applyFinishedCompost as applyFinishedCompostEngine,
  buildCompostPile,
  manureStorageFor,
  registerManureFacility,
  turnCompost,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

// Swine feedstock + a 13,000 kg pit (~520 AU) makes the calibrated liquid-CFO
// winter rule applicable, unlike the 60-layer opening herd.
let base: FarmState = {
  ...run.state,
  livestock: run.state.livestock.map((herd) => ({
    ...herd,
    speciesId: 'swine',
    head: 500,
    manureKg: 20000,
  })),
};
const reg = registerManureFacility(base, 'MF-PIT', 'pit', 13000);
if (!reg.ok) throw new Error('register failed');
base = reg.state;
base = advanceManureStorageNight(base, base.clock, seed);

const pile = buildCompostPile(base, 'MF-PIT', 1000, {
  ...base.clock,
  day: 300,
});
if (!pile.ok) throw new Error('pile failed');
base = pile.state;
const windrowId = pile.data.id;
for (const day of [307, 314, 321]) {
  const turn = turnCompost(base, windrowId, clockAtTick((day - 1) * 4));
  if (turn.ok) base = turn.state;
}
for (let day = 300; day <= 363; day += 1) {
  base = advanceManureStorageNight(base, clockAtTick((day - 1) * 4 + 2), seed);
}
const cured = manureStorageFor(base)?.windrows[0]?.cured ?? false;

// Day 363 is inside the Dec 21-Apr 1 snow/frozen window on seed 1.
const winterWeather = weatherForRunDay({ seed, yearIndex: 0, day: 363 });
const winterDayState: FarmState = {
  ...base,
  clock: clockAtTick((363 - 1) * 4 + 1),
};

async function applyWith(
  state: FarmState,
  extra: Record<string, unknown> = {},
) {
  const session = createSession({ ...run, state });
  const before = session.run.state;
  const res = await invokeTool(session, 'manage_manure', {
    action: 'apply',
    windrowId,
    fieldId: 'F-001',
    ...extra,
  });
  const after = session.run.state;
  const record = after.extendedSystems?.compliance?.violations ?? [];
  const amendments = after.fields[0]?.amendments ?? [];
  return {
    code: res.code,
    data: res.data,
    dataKeys: res.data === undefined ? [] : Object.keys(res.data as object),
    cashDelta: after.finance.cashCents - before.finance.cashCents,
    violationKindsAdded: record
      .filter(
        (violation) =>
          !(before.extendedSystems?.compliance?.violations ?? []).includes(
            violation,
          ),
      )
      .map((violation) => violation.kind),
    amendmentCountAfter: amendments.length,
  };
}

const noVariance = await applyWith(winterDayState);

// Reset the same cured windrow state for the caller-boolean attempt.
const callerBoolean = await applyWith(winterDayState, {
  emergencyDnrVariance: true,
});

// State-issued variance: `issue_dnr_variance` is the only writer.
const varianceSession = createSession({ ...run, state: winterDayState });
const varianceRes = await invokeTool(varianceSession, 'issue_dnr_variance', {});
const varianceState = varianceSession.run.state;
const withVariance = await applyWith(varianceState);

// Direct engine result exposes the efficacy factor the tool response hides.
const engineNoVariance = applyFinishedCompostEngine(
  winterDayState,
  windrowId,
  'F-001',
  winterDayState.clock,
  seed,
);
const engineWithVariance = applyFinishedCompostEngine(
  varianceState,
  windrowId,
  'F-001',
  varianceState.clock,
  seed,
);

const out = {
  seed,
  cured,
  winterWeather: {
    tMinC: winterWeather.tMinC,
    precipMm: winterWeather.precipMm,
    day: 363,
  },
  noVariance,
  callerBoolean,
  varianceIssue: {
    code: varianceRes.code,
    data: varianceRes.data,
    record: varianceState.extendedSystems?.manureVariances ?? [],
  },
  withVariance,
  engineEfficacy: {
    noVariance: engineNoVariance.ok ? engineNoVariance.data.efficacyFactor : null,
    withVariance: engineWithVariance.ok
      ? engineWithVariance.data.efficacyFactor
      : null,
  },
};
console.log(JSON.stringify(out, null, 2));
