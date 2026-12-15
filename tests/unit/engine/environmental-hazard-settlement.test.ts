/**
 * Environmental hazard settlement (WP-EN02 bounded core): a persisted hazard
 * magnitude reaches the settled value exactly once - heat-dome uplift in the
 * weather read, nightly rest decay of parasite load - and no-event days stay
 * untouched.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { evaluateCropKillGates } from '../../../src/farmbench/engine/crop-kill-gates.ts';
import {
  advancePaddocksNight,
  decayParasiteLoad,
  PARASITE_DECAY_PER_REST_DAY,
  PARASITE_LOAD_FLOOR,
} from '../../../src/farmbench/engine/grazing.ts';
import {
  activeHeatDomeUpliftC,
  type PersistedWeatherHazard,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';

const SEED = 'hazard-settlement';
const YEAR = 0;
const DAY = 200;
const TICK = (DAY - 1) * 4 + 3;

function dome(
  overrides: Partial<PersistedWeatherHazard> = {},
): PersistedWeatherHazard {
  return {
    eventId: 'heat_dome',
    startTick: TICK - 4,
    expiresAtTick: TICK + 4,
    tMaxUpliftC: 6,
    ...overrides,
  };
}

function regionWeather(
  events?: readonly PersistedWeatherHazard[],
  tick?: number,
) {
  return weatherForRunDay({
    seed: SEED,
    yearIndex: YEAR,
    day: DAY,
    ...(events === undefined ? {} : { events }),
    ...(tick === undefined ? {} : { tick }),
  });
}

// @lat: [[unit-engine#Engine unit tests#agronomy system]]
describe('heat-dome uplift settles once in the weather read', () => {
  test('a run with no active dome settles the baseline day unchanged', async () => {
    const run = await createRun({ seed: SEED });
    const baseline = regionWeather();
    expect(
      regionWeather(run.state.events, run.state.clock.ticks),
    ).toEqual(baseline);
  });

  test('an armed dome raises local tMax by its published magnitude', () => {
    const baseline = regionWeather();
    const settled = regionWeather([dome()], TICK);
    expect(settled.tMaxC).toBeCloseTo(baseline.tMaxC + 6, 5);
    expect(settled.tMinC).toBeGreaterThan(baseline.tMinC);
    expect(settled.et0Mm).toBeGreaterThan(baseline.et0Mm);
  });

  test('no active dome leaves the day unchanged', () => {
    const baseline = regionWeather();
    expect(regionWeather([], TICK)).toEqual(baseline);
    expect(regionWeather([dome({ startTick: TICK + 1 })], TICK)).toEqual(
      baseline,
    );
    expect(regionWeather([dome({ expiresAtTick: TICK })], TICK)).toEqual(
      baseline,
    );
    expect(regionWeather([dome()], TICK - 8)).toEqual(baseline);
  });

  test('overlapping dome records apply once with the strongest uplift', () => {
    const baseline = regionWeather();
    const weak = dome({ tMaxUpliftC: 3 });
    const strong = dome({
      tMaxUpliftC: 7,
      startTick: TICK - 8,
      expiresAtTick: TICK + 8,
    });
    expect(activeHeatDomeUpliftC([weak, strong], TICK)).toBe(7);
    const settled = regionWeather([weak, strong], TICK);
    expect(settled.tMaxC).toBeCloseTo(baseline.tMaxC + 7, 5);
  });

  test('the settled uplift moves the flowering heat loss', () => {
    const upliftC = activeHeatDomeUpliftC([dome()], TICK);
    expect(upliftC).toBeGreaterThan(0);
    const heatGroup = { crop: 'soybean' as const, stage: 'R1_R2' };
    const cool = evaluateCropKillGates({
      stage: 'flowering',
      cropId: 'soybean',
      phase: 'night',
      tMaxC: 31,
      heatGroup,
      floweringHotDays: 3,
    });
    const hot = evaluateCropKillGates({
      stage: 'flowering',
      cropId: 'soybean',
      phase: 'night',
      tMaxC: 31 + upliftC,
      heatGroup,
      floweringHotDays: 3,
    });
    expect(cool.floweringHeatFactor).toBe(1);
    expect(cool.floweringHotDays).toBe(0);
    expect(hot.floweringHotDays).toBe(4);
    expect(hot.floweringHeatFactor).toBeLessThan(1);
  });
});

interface RestPaddock {
  readonly id: string;
  readonly forageKgHa: number;
  readonly restDays: number;
  readonly forageCeilingKgHa: number;
  readonly forageCeilingMaxKgHa: number;
  readonly parasiteLoad?: number;
}

function paddock(overrides: Partial<RestPaddock> = {}): RestPaddock {
  return {
    id: 'P-1',
    forageKgHa: 2_000,
    restDays: 0,
    forageCeilingKgHa: 2_500,
    forageCeilingMaxKgHa: 2_500,
    parasiteLoad: 0.5,
    ...overrides,
  };
}

function restNights(
  paddocks: readonly RestPaddock[],
  nights: number,
  occupiedPaddockIds?: ReadonlySet<string>,
): RestPaddock[] {
  let current = [...paddocks];
  for (let night = 0; night < nights; night += 1) {
    current = advancePaddocksNight(current, {
      cropYearDay: 150,
      rainMm: 0,
      ...(occupiedPaddockIds === undefined ? {} : { occupiedPaddockIds }),
    });
  }
  return current;
}

// @lat: [[unit-engine#Engine unit tests#rotation: overgraze degrades, rest recovers]]
describe('nightly rest settles parasite load', () => {
  test('a rest night decays the load once by the shared rate', () => {
    const [settled] = restNights([paddock()], 1);
    expect(settled?.parasiteLoad).toBe(0.5 * PARASITE_DECAY_PER_REST_DAY);
  });

  test('a 60-day rest reaches the clean floor from a moderate load', () => {
    const [settled] = restNights([paddock({ parasiteLoad: 0.2 })], 60);
    expect(settled?.parasiteLoad).toBe(PARASITE_LOAD_FLOOR);
  });

  test('a long rest floors a heavy load instead of freezing it', () => {
    const [short] = restNights([paddock()], 10);
    expect(short?.parasiteLoad).toBeCloseTo(
      0.5 * PARASITE_DECAY_PER_REST_DAY ** 10,
      10,
    );
    const [long] = restNights([paddock()], 120);
    expect(long?.parasiteLoad).toBe(PARASITE_LOAD_FLOOR);
  });

  test('an occupied paddock holds its load and rest clock', () => {
    const [settled] = restNights([paddock()], 1, new Set(['P-1']));
    expect(settled?.parasiteLoad).toBe(0.5);
    expect(settled?.restDays).toBe(0);
  });

  test('a paddock without a parasite record gains no field', () => {
    const [settled] = advancePaddocksNight(
      [{ id: 'P-2', forageKgHa: 1_000, restDays: 3 }],
      { cropYearDay: 300, rainMm: 0 },
    );
    expect(settled).toBeDefined();
    expect(settled !== undefined && 'parasiteLoad' in settled).toBe(false);
    expect(settled?.restDays).toBe(4);
    expect(settled?.forageKgHa).toBe(1_000);
  });

  test('the shared decay never raises a clean paddock', () => {
    expect(decayParasiteLoad(0, 30)).toBe(0);
    expect(decayParasiteLoad(0.005, 30)).toBe(0.005);
    expect(decayParasiteLoad(0.5, 0)).toBe(0.5);
    expect(decayParasiteLoad(0.5, 60)).toBeCloseTo(0.5 * 0.95 ** 60, 12);
  });
});
