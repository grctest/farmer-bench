/** Regressions for the agent-readiness v6 body-condition and reserve findings. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import * as reservesModule from '../../src/farmbench/engine/livestock-reserves.ts';
import {
  allocateProportionalShares,
  herdDetailNutritionStatus,
  nutritionShareAlerts,
  publishedGrazingDaysAvailable,
  publishedReserveStatus,
  reserveCoverageDaysForHerd,
  reserveQualityReport,
  UNBOUNDED_DAYS_SENTINEL,
} from '../../src/farmbench/engine/livestock-reserves.ts';
import { herdSufficiency } from '../../src/farmbench/engine/livestock-tick-helpers.ts';
import {
  domainObservationAlerts,
  herdDecisionProjection,
} from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { weatherForStateRead } from '../../src/farmbench/engine/weather.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-body-condition-reserve]]
const catalog = await loadCatalogBundle();
const SEED = 'v6-body-condition-reserve';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
  seed = SEED,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function withHerd(state: FarmState, patch: Partial<HerdState>): FarmState {
  const existing = state.livestock[0];
  if (existing === undefined) throw new Error('starting state has no herd');
  return {
    ...state,
    livestock: [{ ...existing, ...patch } as HerdState],
  };
}

function coldDay(state: FarmState, seed = SEED): number {
  for (let day = 1; day <= 365; day += 1) {
    const weather = weatherForStateRead({
      seed,
      climate: state.climate,
      yearIndex: 0,
      day,
    });
    if (weather !== undefined && weather.tMinC <= -10) return day;
  }
  throw new Error('no cold day found');
}

describe('BC-02 + F-03: get_herd_status exposes nutrition tiers and share alerts', () => {
  test('a zero-feed herd reports starving and every head affected', () => {
    const state = withHerd(baseState(), {
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    expect(result.code).toBe('OK');
    const herd = (data(result)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    const reserves = herd['reserves'] as {
      worstHunger: string;
      affectedHead: number;
      feedShortfall: boolean;
    };
    expect(reserves.worstHunger).toBe('starving');
    expect(reserves.affectedHead).toBe(20);
    expect(reserves.feedShortfall).toBe(true);
    const alerts = herd['alerts'] as {
      code: string;
      enablingTool: string;
      severity: string;
    }[];
    const shareAlert = alerts.find((alert) => alert.code === 'NUTRITION_SHARE');
    expect(shareAlert).toBeDefined();
    expect(shareAlert?.severity).toBe('high');
    expect(shareAlert?.enablingTool).toBe('manage_livestock');
  });

  test('a fully provisioned herd reports ok and zero affected heads', () => {
    const state = withHerd(baseState(), {
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 5_000,
      feedReserveValueCents: 150_000,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    expect(result.code).toBe('OK');
    const herd = (data(result)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    const reserves = herd['reserves'] as {
      worstHunger: string;
      worstThirst: string;
      affectedHead: number;
    };
    expect(reserves.worstHunger).toBe('ok');
    expect(reserves.worstThirst).toBe('ok');
    expect(reserves.affectedHead).toBe(0);
  });

  test('nutritionShareAlerts returns a high-severity alert only for starvation', () => {
    const starving = herdDetailNutritionStatus({
      herdId: 'H-1',
      needs: [
        { id: 'A', feedNeed: 10, waterNeed: 10 },
        { id: 'B', feedNeed: 10, waterNeed: 10 },
      ],
      usableFeed: 5,
      usableWater: 20,
    });
    expect(starving.worstHunger).toBe('starving');
    const alerts = nutritionShareAlerts(starving);
    expect(alerts[0]?.severity).toBe('high');

    const fed = herdDetailNutritionStatus({
      herdId: 'H-2',
      needs: [{ id: 'A', feedNeed: 10, waterNeed: 10 }],
      usableFeed: 10,
      usableWater: 10,
    });
    expect(nutritionShareAlerts(fed)).toEqual([]);
  });

  test('domainObservationAlerts publishes the share alert from the herd need', () => {
    const state = withHerd(baseState(), {
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const alerts = domainObservationAlerts(state, SEED);
    const shareAlert = alerts.find(
      (alert) => alert.id === 'nutrition:feed-share:H-001',
    );
    expect(shareAlert).toBeDefined();
    expect(shareAlert?.severity).toBe('high');
  });
});

describe('F-01: reserveCoverageDaysForHerd has a live caller', () => {
  test('divides total reserve by per-head need times head', () => {
    expect(reserveCoverageDaysForHerd(10, 2, 5)).toBe(1);
    expect(reserveCoverageDaysForHerd(10, 2, 0)).toBe(Number.POSITIVE_INFINITY);
    const report = reserveQualityReport({
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 1_000,
      tMinC: 10,
      dailyFeedKg: 0.11,
      dailyWaterL: 0.25,
      head: 56,
    });
    expect(report.feedDaysRemaining).toBeCloseTo(500 / (0.11 * 56), 1);
    expect(report.waterDaysRemaining).toBeCloseTo(1_000 / (0.25 * 56), 1);
    const zeroHead = reserveQualityReport({
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 1_000,
      tMinC: 10,
      dailyFeedKg: 0.11,
      dailyWaterL: 0.25,
      head: 0,
    });
    expect(zeroHead.feedDaysRemaining).toBe(UNBOUNDED_DAYS_SENTINEL);
    expect(Number.isNaN(zeroHead.waterDaysRemaining)).toBe(false);
  });
});

describe('F-02: deprecated sequential allocator alias is gone', () => {
  test('only the proportional allocator remains and it is deterministic', () => {
    expect('allocateSequentialShares' in reservesModule).toBe(false);
    const needs = [
      { id: 'B', feedNeed: 10, waterNeed: 20 },
      { id: 'A', feedNeed: 10, waterNeed: 20 },
    ];
    const first = allocateProportionalShares(needs, 15, 20);
    const second = allocateProportionalShares(needs, 15, 20);
    expect(first).toEqual(second);
    expect(first.map((row) => row.id)).toEqual(['A', 'B']);
    expect(first[0]?.feedShare).toBe(0.75);
    expect(first[0]?.waterShare).toBe(0.5);
  });
});

describe('F-04: observation nutrition uses species need and weather', () => {
  test('a dairy cow at one day of need is ok; at 0.23 starving; a layer is not falsely starved', () => {
    const base = withHerd(baseState(), {
      speciesId: 'dairy_cow',
      head: 10,
      healthPct: 100,
      feedReserveKg: 0,
      waterReserveL: 0,
    });
    const probe = herdDecisionProjection(base.livestock[0] as HerdState, base);
    const need = probe.nutrition.dailyFeedNeedKgPerDay;
    expect(need).toBeGreaterThan(10);

    const oneDay = withHerd(base, {
      feedReserveKg: 10 * need,
      feedReserveValueCents: 30 * 10 * need,
      waterReserveL: 100_000,
    });
    const oneDayRow = herdDecisionProjection(
      oneDay.livestock[0] as HerdState,
      oneDay,
    );
    expect(oneDayRow.nutrition.feedDaysRemaining).toBeCloseTo(1, 1);
    expect(oneDayRow.nutrition.hungerTier).toBe('ok');

    const starved = withHerd(base, {
      feedReserveKg: 0.23 * 10 * need,
      feedReserveValueCents: Math.round(0.23 * 10 * need * 30),
    });
    const starvedRow = herdDecisionProjection(
      starved.livestock[0] as HerdState,
      starved,
    );
    expect(starvedRow.nutrition.hungerTier).toBe('starving');

    const layerBase = withHerd(baseState(), {
      speciesId: 'layer',
      head: 100,
      healthPct: 100,
      feedReserveKg: 0,
      waterReserveL: 0,
    });
    const layerProbe = herdDecisionProjection(
      layerBase.livestock[0] as HerdState,
      layerBase,
    );
    const layerNeed = layerProbe.nutrition.dailyFeedNeedKgPerDay;
    const layerOneDay = withHerd(layerBase, {
      feedReserveKg: 100 * layerNeed,
      feedReserveValueCents: 30 * 100 * layerNeed,
      waterReserveL: 100_000,
    });
    const layerRow = herdDecisionProjection(
      layerOneDay.livestock[0] as HerdState,
      layerOneDay,
    );
    expect(layerRow.nutrition.hungerTier).toBe('ok');
    expect(layerRow.nutrition.feedShare).toBe(1);
  });
});

describe('F-05: reserve reports read persisted water quality, sizing and heat', () => {
  test('a 0.4 water quality score lowers water cover in get_herd_status', () => {
    const state = withHerd(baseState(), {
      speciesId: 'sheep',
      head: 10,
      waterReserveL: 1_000,
      waterQuality: { qualityScore: 0.4, frozenFraction: 0, heated: true },
      feedReserveKg: 5_000,
      feedReserveValueCents: 150_000,
    });
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    expect(result.code).toBe('OK');
    const herd = (data(result)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    const reserves = herd['reserves'] as {
      waterQuality: number;
      waterDaysRemaining: number;
    };
    expect(reserves.waterQuality).toBeCloseTo(0.4, 3);
    expect(reserves.waterDaysRemaining).toBeCloseTo(
      (1_000 * 0.4) / (5 * 10),
      1,
    );
  });

  test('undersized trough flow reduces water cover; persisted heating clears freezing', () => {
    const base = baseState();
    const cold = coldDay(base);
    const state = withHerd(
      { ...base, clock: { ...base.clock, day: cold } },
      {
        speciesId: 'sheep',
        head: 20,
        waterReserveL: 1_000,
        waterQuality: {
          qualityScore: 1,
          frozenFraction: 0,
          troughSpaces: 1,
          flowLpm: 0.1,
          heated: true,
        },
        feedReserveKg: 5_000,
        feedReserveValueCents: 150_000,
      },
    );
    const sized = invoke(
      'manage_livestock',
      state,
      { action: 'reserves', herdId: 'H-001', tMinC: -15 },
      SEED,
    );
    expect(sized.code).toBe('OK');
    const sizedData = data(sized);
    expect(sizedData['frozenWaterFraction']).toBe(0);
    expect(sizedData['waterQuality']).toBeCloseTo(0.1, 3);

    const unheated = withHerd(state, {
      waterQuality: {
        qualityScore: 1,
        frozenFraction: 0,
        troughSpaces: 1,
        flowLpm: 0.1,
        heated: false,
      },
    });
    const frozen = invoke(
      'manage_livestock',
      unheated,
      { action: 'reserves', herdId: 'H-001', tMinC: -15 },
      SEED,
    );
    expect(data(frozen)['frozenWaterFraction']).toBeGreaterThan(0);
  });
});

describe('F-06 + F-07: condition history follows the persisted score and growth is not BCS', () => {
  test('Night appends the post-drift condition score, not the pre-drift estimate', () => {
    const base = withHerd(baseState(), {
      speciesId: 'sheep',
      head: 20,
      healthPct: 100,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 0,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
      conditionScoreHistory: [5],
    });
    const system = createLivestockSystem(catalog.animals);
    const after = system.run(base, {
      completedClock: clockAtTick(3),
      seed: SEED,
    }) as FarmState;
    const herd = after.livestock[0];
    if (herd === undefined) throw new Error('herd vanished');
    const persisted = herd.conditionScore;
    expect(persisted).toBeDefined();
    const history = herd.conditionScoreHistory ?? [];
    expect(history.length).toBeGreaterThan(0);
    expect(history[history.length - 1]).toBe(
      Math.round((persisted as number) * 10) / 10,
    );
  });

  test('a healthy young broiler carries full condition and no condition mortality', () => {
    const state = withHerd(baseState(), {
      speciesId: 'broiler',
      head: 100,
      healthPct: 100,
      avgWeightKg: 0.4,
      feedReserveKg: 5_000,
      feedReserveValueCents: 150_000,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const herd = state.livestock[0] as HerdState;
    const sufficiency = herdSufficiency({
      herd,
      night: true,
      hazardHealthPenalty: 0,
      growthRatioBySpecies: { broiler: 1.8 },
      startWeightKg: { broiler: 0.04 },
      capWeightKg: { broiler: 2.5 },
      winterTopUpKg: 0,
      feedQuality: 1,
      pastureFeedKgPerHead: 0,
      feedNeedPerHead: 0.11,
      headAfterFox: 100,
      waterAvailability: 1,
      drought: false,
      dailyWaterLPerHead: 0.22,
      clock: state.clock,
    });
    expect(sufficiency.conditionScore).toBeGreaterThanOrEqual(3);
  });

  test('a feed-short broiler trend falls over successive nights', () => {
    const base = withHerd(baseState(), {
      speciesId: 'broiler',
      head: 100,
      healthPct: 100,
      avgWeightKg: 0.4,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 0,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
      conditionScoreHistory: [5],
    });
    const system = createLivestockSystem(catalog.animals);
    let current = base;
    for (let night = 0; night < 5; night += 1) {
      current = system.run(current, {
        completedClock: clockAtTick(3 + night * 4),
        seed: SEED,
      }) as FarmState;
    }
    const herd = current.livestock[0];
    if (herd === undefined) throw new Error('herd vanished');
    const history = herd.conditionScoreHistory ?? [];
    expect(history.length).toBeGreaterThan(2);
    expect(history[history.length - 1]).toBeLessThan(history[0] as number);
  });
});

describe('F-08: condition tracking is discoverable', () => {
  test('untracked herds report conditionTracking false with a track_condition hint', () => {
    const state = baseState();
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    const herd = (data(result)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    expect(herd['conditionTracking']).toBe(false);
    const alerts = herd['alerts'] as {
      code: string;
      enablingTool: string;
      severity: string;
    }[];
    const hint = alerts.find((alert) => alert.code === 'TRACK_CONDITION');
    expect(hint).toBeDefined();
    expect(hint?.enablingTool).toBe('track_condition');
    expect(hint?.severity).toBe('low');
  });

  test('start sets conditionTracking true and stop clears the history key', () => {
    const started = invoke('track_condition', baseState(), {
      herdId: 'H-001',
      mode: 'start',
    });
    expect(started.code).toBe('OK');
    const running = invoke('get_herd_status', started.state, {
      herdId: 'H-001',
    });
    const herd = (data(running)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    expect(herd['conditionTracking']).toBe(true);

    const stopped = invoke('track_condition', started.state, {
      herdId: 'H-001',
      mode: 'stop',
    });
    expect(stopped.code).toBe('OK');
    expect(stopped.state.livestock[0]?.conditionScoreHistory).toBeUndefined();
    const stoppedRead = invoke('get_herd_status', stopped.state, {
      herdId: 'H-001',
    });
    const stoppedHerd = (
      data(stoppedRead)['herds'] as Record<string, unknown>[]
    )[0];
    if (stoppedHerd === undefined) throw new Error('no herd row');
    expect(stoppedHerd['conditionTracking']).toBe(false);
  });
});

describe('F-09: reserve alerts name the right enabling tool', () => {
  test('frozen water names manage_water while a feed shortfall names manage_livestock', () => {
    const base = baseState();
    const day = coldDay(base);
    const state: FarmState = {
      ...withHerd(base, {
        speciesId: 'sheep',
        head: 20,
        feedReserveKg: 0,
        feedReserveValueCents: 0,
        waterReserveL: 1_000,
        waterQuality: { qualityScore: 1, frozenFraction: 0, heated: false },
      }),
      clock: { ...base.clock, day },
    };
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    const herd = (data(result)['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    const alerts = herd['alerts'] as {
      code: string;
      message: string;
      enablingTool: string;
    }[];
    const frozen = alerts.find((alert) => alert.message === 'water frozen');
    expect(frozen).toBeDefined();
    expect(frozen?.enablingTool).toBe('manage_water');
    const feed = alerts.find((alert) => alert.message === 'feed under one day');
    expect(feed).toBeDefined();
    expect(feed?.enablingTool).toBe('manage_livestock');
  });
});

describe('F-10: publishedReserveStatus is wired into observation', () => {
  test('a grazing herd publishes grazing days; no pasture reports zero', () => {
    const base = baseState();
    const herdPatch: Partial<HerdState> = {
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 5_000,
      feedReserveValueCents: 150_000,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    };
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const grazing = withHerd(
      { ...base, fields: [{ ...field, pastureAcres: 10, forageKgHa: 1_000 }] },
      herdPatch,
    );
    const projection = herdDecisionProjection(
      grazing.livestock[0] as HerdState,
      grazing,
    );
    expect(projection.nutrition.reserveStatus.grazingDaysAvailable).toBe(
      publishedGrazingDaysAvailable(
        { acres: 10, forageKgHa: 1_000, growthStage: 'peak' },
        { head: 20, animalUnitPerHead: 0.2, dailyForageKgPerAu: 2 },
        50,
      ),
    );
    const direct = publishedReserveStatus({
      feedReserveKg: 5_000,
      feedReserveValueCents: 150_000,
      waterReserveL: 100_000,
      tMinC: 10,
      heatedWater: true,
      dailyFeedKg: 2,
      dailyWaterL: 5,
      head: 20,
    });
    expect(direct.grazingDaysAvailable).toBe(0);

    const noPasture = withHerd(base, herdPatch);
    const noPastureProjection = herdDecisionProjection(
      noPasture.livestock[0] as HerdState,
      noPasture,
    );
    expect(
      noPastureProjection.nutrition.reserveStatus.grazingDaysAvailable,
    ).toBe(0);
  });
});

describe('invariant safety for adjusted reserve reports', () => {
  test('the starting state with tracking still satisfies invariants', () => {
    const started = invoke('track_condition', baseState(), {
      herdId: 'H-001',
      mode: 'start',
    });
    expect(() => assertStateInvariants(started.state)).not.toThrow();
  });
});
