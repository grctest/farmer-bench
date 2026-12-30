/**
 * Probe 1 — RNG stream isolation and seed-addressing of the wildlife draw.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-01-stream-isolation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { RNG_STREAMS, rngPhaseCoordinate, uniform } from '../../../../../src/farmbench/core/rng.ts';
import { wildlifePressure, WILDLIFE_IDS } from '../../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const field = { ...base.fields[0], cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1, stage: 'V6' } };
const clock = (day: number, yearIndex = 0) => ({ yearIndex, day, phase: 'morning' as const, ticks: (day - 1) * 4 });

const p110 = wildlifePressure('1', clock(110), field);
const p110Replay = wildlifePressure('1', clock(110), field);
const p110OtherSeed = wildlifePressure('2', clock(110), field);
const p110NextYear = wildlifePressure('1', clock(110, 1), field);
const p110OtherField = wildlifePressure('1', clock(110), { ...field, id: 'F-002' });
const p120 = wildlifePressure('1', clock(120), field);

const streamCount = RNG_STREAMS.filter((name) => name === 'wildlife').length;
const wildlifeIndex = RNG_STREAMS.indexOf('wildlife');
const adviceIndex = RNG_STREAMS.indexOf('advice');
const pestIndex = RNG_STREAMS.indexOf('agronomy.pest');

// Isolate one wildlife draw and show a draw from another stream at the same
// coordinate is unrelated.
const wCoord = rngPhaseCoordinate(0, 'wildlife', 'field', field.id);
const aCoord = rngPhaseCoordinate(0, 'wildlife', 'scout', field.id);
const isolated = {
  wildlifeFieldDraw: uniform('1', 'wildlife', 110, wCoord, 1),
  wildlifeScoutPhaseDraw: uniform('1', 'wildlife', 110, aCoord, 21),
  adviceAtSameCoord: uniform('1', 'advice', 110, wCoord, 1),
  weatherAtSameCoord: uniform('1', 'weather', 110, wCoord, 1),
};

const out = {
  seed: '1',
  rngStreams: {
    total: RNG_STREAMS.length,
    wildlifeOccurrences: streamCount,
    wildlifeIndex,
    adviceIndex,
    pestIndex,
    distinctStreamNames: new Set(RNG_STREAMS).size,
  },
  pressure: {
    day110: p110,
    replayEqualsFirst: JSON.stringify(p110Replay) === JSON.stringify(p110),
    otherSeedEqualsFirst: JSON.stringify(p110OtherSeed) === JSON.stringify(p110),
    nextYearEqualsFirst: JSON.stringify(p110NextYear) === JSON.stringify(p110),
    otherFieldEqualsFirst: JSON.stringify(p110OtherField) === JSON.stringify(p110),
    day120: p120,
    day120Goose: p120['goose'],
  },
  isolatedDraws: isolated,
  streamSeparation: {
    wildlifeVsAdvice: isolated.wildlifeFieldDraw !== isolated.adviceAtSameCoord,
    wildlifeVsWeather: isolated.wildlifeFieldDraw !== isolated.weatherAtSameCoord,
    fieldVsScoutPhase: isolated.wildlifeFieldDraw !== isolated.wildlifeScoutPhaseDraw,
  },
  speciesDrawOrder: WILDLIFE_IDS,
};
console.log(JSON.stringify(out, null, 2));
