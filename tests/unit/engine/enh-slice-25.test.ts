/** Slice 25: market-channel read parity, hive-siting neighbour, outlook drydown/year wrap, automation rules. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  channelSaleUnit,
  directSalesCounterKey,
} from '../../../src/farmbench/engine/direct-channels.ts';
import { estimateCalibratedHarvestMoisturePct } from '../../../src/farmbench/engine/harvest-moisture.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  AutomationRuleState,
  CertificationApplicationState,
  FarmState,
  NeighbourState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-25]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function baseState(): FarmState {
  const state = buildStartingState(requireCatalog());
  const field = state.fields[0];
  if (field === undefined) return state;
  // The outlook only publishes a moisture number for a cropped field (F-11):
  // attach a standing corn crop so the drydown assertions exercise the path.
  const cropStand = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1_000,
    plantingDay: 60,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 150,
    yieldUnit: 'bu',
  });
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, cropStand } : candidate,
    ),
  };
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('state has no field');
  return field;
}

interface ToolResultLike {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
  seed = 'slice-25',
): ToolResultLike {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, { catalog: requireCatalog(), seed });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

interface ChannelRow {
  readonly id: string;
  readonly price_premium_pct?: number;
  readonly daily_capacity_units?: number;
  readonly effectivePremiumPct: number;
  readonly contractDefaultCount: number;
  readonly soldToday: number;
  readonly capacity: number | null;
  readonly remainingCapacity: number | null;
  readonly gateSatisfied: boolean;
}

function channelRows(state: FarmState): readonly ChannelRow[] {
  return dataOf<{ channels: readonly ChannelRow[] }>(
    invoke('get_market_channels', state, {}),
  ).channels;
}

function channelRow(state: FarmState, id: string): ChannelRow {
  const row = channelRows(state).find((candidate) => candidate.id === id);
  if (row === undefined) throw new Error(`channel ${id} missing`);
  return row;
}

function directCappedChannel() {
  const channel = requireCatalog().markets.channels.find(
    (candidate) =>
      candidate.channel_type === 'direct' &&
      candidate.daily_capacity_units !== undefined,
  );
  if (channel === undefined) throw new Error('no capped direct channel');
  return channel;
}

function withSalePaths(
  state: FarmState,
  paths: {
    readonly contracts?: number;
    readonly defaults?: number;
    readonly directSales?: Readonly<Record<string, number>>;
    readonly directSalesDay?: number;
    readonly directSalesYearIndex?: number;
  },
): FarmState {
  const prior = state.extendedSystems?.marketSalePaths;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: {
        ...prior,
        contracts: paths.contracts ?? prior?.contracts ?? 0,
        ...(paths.defaults === undefined ? {} : { defaults: paths.defaults }),
        ...(paths.directSales === undefined
          ? {}
          : { directSales: paths.directSales }),
        ...(paths.directSalesDay === undefined
          ? {}
          : { directSalesDay: paths.directSalesDay }),
        ...(paths.directSalesYearIndex === undefined
          ? {}
          : { directSalesYearIndex: paths.directSalesYearIndex }),
      },
    },
  };
}

describe('market-channel read model mirrors the sale path', () => {
  test('F38-04 a stale sales day does not report yesterday’s sold units', () => {
    const start = baseState();
    const state: FarmState = { ...start, clock: { ...start.clock, day: 10 } };
    const channel = directCappedChannel();
    const capacity = channel.daily_capacity_units ?? 0;
    const saleUnit = channelSaleUnit(channel, '*');
    // The writer stores the day-scoped key the reader now reads.
    const counterKey = `${directSalesCounterKey(
      channel.id,
      '*',
      saleUnit,
    )}:${state.clock.yearIndex}:${state.clock.day}`;

    const stale = channelRow(
      withSalePaths(state, {
        directSales: { [counterKey]: 7 },
        directSalesDay: 9,
        directSalesYearIndex: state.clock.yearIndex,
      }),
      channel.id,
    );
    expect(stale.soldToday).toBe(0);
    expect(stale.remainingCapacity).toBe(capacity);

    const sameDay = channelRow(
      withSalePaths(state, {
        directSales: { [counterKey]: 7 },
        directSalesDay: 10,
        directSalesYearIndex: state.clock.yearIndex,
      }),
      channel.id,
    );
    expect(sameDay.soldToday).toBe(7);
    expect(sameDay.remainingCapacity).toBe(capacity - 7);

    const otherYear = channelRow(
      withSalePaths(state, {
        directSales: { [counterKey]: 7 },
        directSalesDay: 10,
        directSalesYearIndex: state.clock.yearIndex + 1,
      }),
      channel.id,
    );
    expect(otherYear.soldToday).toBe(0);
    expect(otherYear.remainingCapacity).toBe(capacity);
  });

  test('NEW-02 an uncapped channel reports null capacity, not zero', () => {
    const uncappedChannel = {
      ...requireCatalog().markets.channels.find(
        (candidate) => candidate.channel_type === 'direct',
      )!,
      id: 'direct_uncapped_fixture',
      daily_capacity_units: undefined,
    };
    const customCatalog = {
      ...requireCatalog(),
      markets: {
        ...requireCatalog().markets,
        channels: [...requireCatalog().markets.channels, uncappedChannel],
      },
    };
    const entry = findTool('get_market_channels');
    if (entry === undefined) throw new Error('get_market_channels missing');
    const row = (
      entry.invoke(
        baseState(),
        {},
        { catalog: customCatalog, seed: 'slice-25' },
      ).data as { channels: readonly ChannelRow[] }
    ).channels.find((candidate) => candidate.id === 'direct_uncapped_fixture');
    expect(row?.capacity).toBeNull();
    expect(row?.remainingCapacity).toBeNull();

    const capped = channelRow(
      withSalePaths(baseState(), { directSales: {} }),
      directCappedChannel().id,
    );
    expect(capped.capacity).toBe(
      directCappedChannel().daily_capacity_units ?? 0,
    );
    expect(capped.remainingCapacity).toBe(
      directCappedChannel().daily_capacity_units ?? 0,
    );
  });

  test('F38-01 contract defaults are published as a count, not a premium', () => {
    const clean = channelRow(baseState(), 'direct_csa');
    const defaulted = channelRow(
      withSalePaths(baseState(), { defaults: 3 }),
      'direct_csa',
    );
    expect(clean.contractDefaultCount).toBe(0);
    expect(defaulted.contractDefaultCount).toBe(3);
    expect(defaulted.effectivePremiumPct).toBe(clean.effectivePremiumPct);
    // Direct channels publish the standing-scaled premium, not the raw headline.
    expect(clean.effectivePremiumPct).toBeLessThanOrEqual(
      clean.price_premium_pct ?? 0,
    );
  });

  test('F38-02 the certification gate is clock-derived like the sale path', () => {
    const base = baseState();
    const start: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: { applications: [] },
      },
    };
    const application: CertificationApplicationState = {
      id: 'CERT-SLICE-25',
      certificationId: 'local_csa',
      status: 'certified',
      startedAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      certifiedAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      expiresAt: { yearIndex: 1, day: 1, phase: 'morning', ticks: 0 },
      acres: 10,
      feeCents: 800,
      recordCount: 1,
      // A certified claim only satisfies the gate when its annual record
      // carries dated field evidence, matching the sale path.
      records: [{ fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'field_work' }],
    };
    const withApplication = (
      next: CertificationApplicationState,
    ): FarmState => ({
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        certifications: { applications: [next] },
      },
    });

    expect(channelRow(start, 'food_hub').gateSatisfied).toBe(false);

    const activeRow = channelRow(withApplication(application), 'food_hub');
    expect(activeRow.gateSatisfied).toBe(true);

    const suspendedRow = channelRow(
      withApplication({
        ...application,
        status: 'suspended',
        suspendedUntilDay: 100,
        suspendedUntilYearIndex: 0,
      }),
      'food_hub',
    );
    expect(suspendedRow.gateSatisfied).toBe(false);

    const expiredRow = channelRow(
      withApplication({
        ...application,
        expiresAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      }),
      'food_hub',
    );
    expect(expiredRow.gateSatisfied).toBe(false);
  });
});

function neighbour(overrides: Partial<NeighbourState> = {}): NeighbourState {
  return {
    id: 'NB-SLICE-25',
    name: 'Downwind beekeeper',
    kind: 'beekeeper',
    acres: 20,
    distanceKm: 0.5,
    bearing: 'north',
    sensitiveCrop: false,
    waterBody: false,
    standing: 60,
    complaints: 0,
    ...overrides,
  };
}

interface HiveData {
  readonly nearestSensitiveNeighbour: NeighbourState | null;
  readonly neighbourDistanceKm: number;
  readonly hazardFactor: number;
}

describe('hive siting names the sensitive neighbour', () => {
  test('M1 a nearby sensitive neighbour supplies the default distance', () => {
    const state: FarmState = { ...baseState(), neighbours: [neighbour()] };
    const data = dataOf<HiveData>(
      invoke('assess_hive_siting', state, { siteKind: 'spray_adjacent' }),
    );
    expect(data.nearestSensitiveNeighbour?.id).toBe('NB-SLICE-25');
    expect(data.neighbourDistanceKm).toBe(0.5);
    expect(data.hazardFactor).toBeCloseTo(0.15 * 0.9, 10);
  });

  test('M1 no sensitive neighbour leaves a null neighbour and neutral distance', () => {
    const state: FarmState = { ...baseState(), neighbours: [] };
    const data = dataOf<HiveData>(
      invoke('assess_hive_siting', state, { siteKind: 'spray_adjacent' }),
    );
    expect(data.nearestSensitiveNeighbour).toBeNull();
    expect(data.neighbourDistanceKm).toBe(5);
    expect(data.hazardFactor).toBeCloseTo(0.15 * 0.2, 10);
  });

  test('M1 an explicit caller distance still wins', () => {
    const state: FarmState = { ...baseState(), neighbours: [neighbour()] };
    const data = dataOf<HiveData>(
      invoke('assess_hive_siting', state, {
        siteKind: 'spray_adjacent',
        neighbourDistanceKm: 3,
      }),
    );
    expect(data.neighbourDistanceKm).toBe(3);
    expect(data.nearestSensitiveNeighbour?.id).toBe('NB-SLICE-25');
  });
});

function withDrydownRate(state: FarmState, rate: number): FarmState {
  const field = firstField(state);
  return {
    ...state,
    fields: [
      {
        ...field,
        microclimate: {
          ...fieldWeatherProfileForField(field),
          drydownRatePctPerDay: rate,
        },
      },
      ...state.fields.slice(1),
    ],
  };
}

interface OutlookData {
  readonly fields: readonly {
    readonly fieldId: string;
    readonly predictedMoisturePct: number;
  }[];
}

function outlookMoisture(state: FarmState, seed: string): number {
  const field = firstField(state);
  const data = dataOf<OutlookData>(
    invoke('get_field_harvest_outlook', state, { fieldId: field.id }, seed),
  );
  const row = data.fields[0];
  if (row === undefined) throw new Error('outlook row missing');
  return row.predictedMoisturePct;
}

/** Reference outlook that mirrors the fixed drydown guard and year rollover. */
function referenceOutlookMoisture(
  state: FarmState,
  seed: string,
  rollYear: boolean,
): number {
  const field = firstField(state);
  const profile = fieldWeatherProfileForField(field);
  const profileRate = profile.drydownRatePctPerDay ?? 0;
  const weatherDays = Array.from({ length: 7 }, (_, offset) => {
    const ordinal = state.clock.day + offset - 1;
    const yearIndex = rollYear
      ? state.clock.yearIndex + Math.floor(ordinal / 365)
      : state.clock.yearIndex;
    const day = (ordinal % 365) + 1;
    return weatherForField({
      seed,
      climate: state.climate,
      yearIndex,
      day,
      fieldId: field.id,
      profile,
      climateCatalog: requireCatalog().climate,
    });
  });
  return estimateCalibratedHarvestMoisturePct({
    cropId: field.cropStand?.cropId ?? 'corn',
    baseDrydownRatePctPerDay: profileRate > 0 ? profileRate : 0.65,
    ...(profileRate > 0 ? { drydownRateOverridePctPerDay: profileRate } : {}),
    maturityMoisturePct: 30,
    rewetPctPerMm: 0.4,
    baseTemperatureC: 10,
    weatherDays,
    relativeHumidityPct: weatherDays.map(() => undefined),
  });
}

describe('harvest outlook drydown and year window', () => {
  test('M3 a zero profile rate falls back to the calibrated drydown', () => {
    const unset = withDrydownRate(baseState(), 0);
    expect(outlookMoisture(unset, 'slice-25')).toBe(
      referenceOutlookMoisture(unset, 'slice-25', true),
    );
    expect(outlookMoisture(unset, 'slice-25')).toBe(
      outlookMoisture(withDrydownRate(baseState(), 0.65), 'slice-25'),
    );
  });

  test('M3 a positive profile rate still overrides', () => {
    const fast = withDrydownRate(baseState(), 2);
    expect(outlookMoisture(fast, 'slice-25')).toBe(
      referenceOutlookMoisture(fast, 'slice-25', true),
    );
  });

  test('N2 the year index rolls with a window that crosses New Year', () => {
    const start = baseState();
    const state: FarmState = {
      ...start,
      clock: { ...start.clock, day: 363, yearIndex: 2 },
      // No pinned regime: the year index then selects the weather regime.
      climate: {},
    };
    const seeds = Array.from(
      { length: 16 },
      (_, index) => `slice-25-wrap-${index}`,
    );
    const rolled = (seed: string) =>
      referenceOutlookMoisture(state, seed, true);
    const unrolled = (seed: string) =>
      referenceOutlookMoisture(state, seed, false);
    const seed = seeds.find(
      (candidate) => rolled(candidate) !== unrolled(candidate),
    );
    expect(seed).toBeDefined();
    if (seed === undefined) return;
    expect(outlookMoisture(state, seed)).toBe(rolled(seed));
    expect(outlookMoisture(state, seed)).not.toBe(unrolled(seed));
  });
});

describe('automation status publishes standing rules', () => {
  test('FB-08-01 set rules are listed with bindings and cancel removes them', () => {
    const start: FarmState = { ...baseState(), automation: { rules: [] } };
    const field = firstField(start);
    const first = invoke('set_automation', start, {
      ruleType: 'irrigation_timer',
      ruleId: 'RULE-IRR',
      fieldId: field.id,
      triggerPct: 35,
      amount: 12,
    });
    expect(first.code).toBe('OK');
    const second = invoke('set_automation', first.state, {
      ruleType: 'security',
      ruleId: 'RULE-SEC',
    });
    expect(second.code).toBe('OK');

    const status = dataOf<{ rules: readonly AutomationRuleState[] }>(
      invoke('get_automation_status', second.state),
    );
    expect(status.rules.map((rule) => rule.id)).toEqual([
      'RULE-IRR',
      'RULE-SEC',
    ]);
    expect(status.rules[0]?.fieldId).toBe(field.id);
    expect(status.rules[0]?.triggerPct).toBe(35);

    const cancelled = invoke('set_automation', second.state, {
      ruleId: 'RULE-IRR',
      cancel: true,
    });
    expect(cancelled.code).toBe('OK');
    const after = dataOf<{ rules: readonly AutomationRuleState[] }>(
      invoke('get_automation_status', cancelled.state),
    );
    expect(after.rules.map((rule) => rule.id)).toEqual(['RULE-SEC']);
  });
});
