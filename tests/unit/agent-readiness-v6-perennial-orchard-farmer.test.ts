/** Agent-readiness v6 regressions for perennial orchard/vineyard blocks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  blockDiseasePressureDeltaForWeather,
  diseasePressureStampedField,
  establishBlock,
  harvestBlock,
  PERENNIAL_PROFILES,
  perennialBearsWithinHorizon,
  perennialBlockAcres,
  perennialBlockAlerts,
  perennialBlockFactor,
  perennialBlockView,
  UNTHINNED_CROP_LOAD_UPLIFT_PCT,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeDetailedNav } from '../../src/farmbench/engine/scoring.ts';
import { detailedNavSync } from '../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { perennialBlockToolEntries } from '../../src/farmbench/tools/registry/perennial-blocks.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function funded(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'v6 perennial test capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function withBlock(
  state: FarmState,
  cropId: 'apple' | 'strawberry',
  patch: Record<string, unknown> = {},
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            perennialBlock: {
              cropId,
              trainingSystem: 'open_center',
              establishedYearIndex: state.clock.yearIndex,
              establishedDay: state.clock.day,
              cropLoadPct: PERENNIAL_PROFILES[cropId].targetCropLoadPct,
              yieldHistory: [],
              ...patch,
            },
          }
        : field,
    ),
  };
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

// @lat: [[unit#Unit test suite#agent-readiness-v6-perennial-orchard-farmer]]
describe('v6 perennial orchard findings', () => {
  test('F-01 multi-year horizon reaches bearing while a 365-day run discloses the gate', () => {
    const state = funded();
    const established = establishBlock(
      state,
      FIELD,
      'apple',
      'open_center',
      state.clock,
    );
    if (!established.ok) throw new TypeError('establish failed');
    const defaultField = fieldOf(established.state);
    expect(
      perennialBlockView(established.state, defaultField)?.bearsWithinHorizon,
    ).toBe(false);

    // The 365-day noon horizon still rejects a juvenile apple harvest.
    const juvenile = harvestBlock(
      established.state,
      FIELD,
      established.state.clock,
      'v6-f01',
    );
    expect(juvenile).toEqual({ ok: false, code: 'NOT_BEARING' });

    // A multi-year run horizon lets the same block reach its bearing year.
    const horizonState: FarmState = {
      ...established.state,
      runConfig: { ...established.state.runConfig, runHorizonDays: 4 * 365 },
    };
    expect(
      perennialBlockView(horizonState, defaultField)?.bearsWithinHorizon,
    ).toBe(true);
    const bearingClock = { ...horizonState.clock, yearIndex: 3, day: 200 };
    const harvested = harvestBlock(horizonState, FIELD, bearingClock, 'v6-f01');
    expect(harvested.ok).toBe(true);

    // The in-horizon strawberry path harvests on day 2.
    const strawberry = establishBlock(
      state,
      FIELD,
      'strawberry',
      'open_center',
      state.clock,
    );
    if (!strawberry.ok) throw new TypeError('establish failed');
    const day2 = { ...strawberry.state.clock, day: 2 };
    const firstHarvest = harvestBlock(strawberry.state, FIELD, day2, 'v6-f01');
    expect(firstHarvest.ok).toBe(true);
  });

  test('F-02 standard opening can establish a partial strawberry block', () => {
    const state = buildStartingState(catalog);
    const establish = findTool('establish_perennial_block');
    if (establish === undefined) throw new TypeError('missing establish tool');
    const cashBefore = state.finance.cashCents;

    // Cheapest full 40-acre block exceeds cash (and cash + line).
    const full = establish.invoke(state, {
      fieldId: FIELD,
      cropId: 'strawberry',
      trainingSystem: 'spur_pruned',
    });
    expect(full.code).toBe('INSUFFICIENT_FUNDS');
    expect(full.state.finance.cashCents).toBe(cashBefore);

    // A 10-acre block fits the opening cash.
    const small = establish.invoke(state, {
      fieldId: FIELD,
      cropId: 'strawberry',
      trainingSystem: 'spur_pruned',
      acres: 10,
    });
    expect(small.code).toBe('OK');
    expect(small.state.finance.cashCents).toBe(cashBefore - 5_520_000);
    expect(
      perennialBlockAcres(
        fieldOf(small.state),
        fieldOf(small.state).perennialBlock,
      ),
    ).toBe(10);

    const profiles = findTool('get_perennial_profiles');
    if (profiles === undefined) throw new TypeError('missing profiles tool');
    const payload = profiles.invoke(state, {}).data as {
      availableLiquidityCents: number;
      profiles: Array<{
        cropId: string;
        affordableAcresForLiquidity: number;
        noAffordableBlock: boolean;
      }>;
    };
    expect(payload.availableLiquidityCents).toBe(15_000_000);
    const strawberry = payload.profiles.find(
      (row) => row.cropId === 'strawberry',
    );
    expect(strawberry?.affordableAcresForLiquidity).toBeGreaterThan(0);
    expect(strawberry?.noAffordableBlock).toBe(false);
  });

  test('F-03 missed-window alerts do not report late before a window opens', () => {
    const state = withBlock(buildStartingState(catalog), 'strawberry');
    const early = { ...state, clock: { ...state.clock, day: 2 } };
    const earlyThin = perennialBlockAlerts(early).find((alert) =>
      alert.id.includes(':thin:'),
    );
    expect(earlyThin?.message).not.toContain('day(s) late');
    expect(earlyThin?.severity).toBe('low');

    const late = { ...state, clock: { ...state.clock, day: 170 } };
    const lateThin = perennialBlockAlerts(late).find((alert) =>
      alert.id.includes(':thin:'),
    );
    expect(lateThin?.message).toContain('20 day(s) late');
    expect(lateThin?.severity).toBe('medium');
  });

  test('F-04 disease and skipped-year writers are live', () => {
    const state = withBlock(funded(), 'strawberry');
    const field = fieldOf(state);
    const nightClock = { ...state.clock, phase: 'night' as const };
    expect(
      blockDiseasePressureDeltaForWeather(
        { precipMm: 0, relativeHumidityPct: 40 },
        nightClock,
      ),
    ).toBe(0);
    const dry = diseasePressureStampedField(
      state,
      field,
      { precipMm: 0, relativeHumidityPct: 40, wetStreakDays: 1 },
      nightClock,
    );
    expect(dry.perennialBlock?.diseasePressurePct).toBeUndefined();
    const cleanFactor = perennialBlockFactor(dry, nightClock, 'v6-f04');

    const wet = diseasePressureStampedField(
      state,
      field,
      { precipMm: 6, relativeHumidityPct: 90, wetStreakDays: 2 },
      nightClock,
    );
    expect(wet.perennialBlock?.diseasePressurePct).toBeGreaterThan(0);
    const wetState = {
      ...state,
      fields: state.fields.map((item) => (item.id === FIELD ? wet : item)),
    };
    expect(
      perennialBlockAlerts(wetState).some((alert) =>
        alert.id.includes(':disease:'),
      ),
    ).toBe(true);
    expect(perennialBlockFactor(wet, nightClock, 'v6-f04')).toBeLessThan(
      cleanFactor,
    );

    // Harvest backfills a missed bearing year through recordBlockSkippedYear.
    const apple = withBlock(funded(), 'apple');
    const harvestClock = { ...apple.clock, yearIndex: 4, day: 200 };
    const harvested = harvestBlock(apple, FIELD, harvestClock, 'v6-f04');
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) return;
    const history = fieldOf(harvested.state).perennialBlock?.yieldHistory ?? [];
    expect(
      history.some((entry) => entry.year === 3 && entry.skipped === true),
    ).toBe(true);
  });

  test('F-05 profile yearsToBearing matches status at establishment', () => {
    const apple = establishBlock(
      funded(),
      FIELD,
      'apple',
      'open_center',
      funded().clock,
    );
    if (!apple.ok) throw new TypeError('establish failed');
    const profiles = findTool('get_perennial_profiles');
    const status = findTool('get_perennial_status');
    if (profiles === undefined || status === undefined) {
      throw new TypeError('missing perennial read tools');
    }
    const profileRows = (
      profiles.invoke(apple.state, {}).data as {
        profiles: Array<{ cropId: string; yearsToBearing: number }>;
      }
    ).profiles;
    const statusBlock = (
      status.invoke(apple.state, {}).data as {
        blocks: Array<{ yearsToBearing: number }>;
      }
    ).blocks[0];
    expect(
      profileRows.find((row) => row.cropId === 'apple')?.yearsToBearing,
    ).toBe(3);
    expect(
      profileRows.find((row) => row.cropId === 'strawberry')?.yearsToBearing,
    ).toBe(0);
    expect(statusBlock?.yearsToBearing).toBe(3);
  });

  test('F-06 unthinned bearing season costs quality and thinning restores it', () => {
    const base = funded();
    const prunedPatch = {
      lastPruneYearIndex: base.clock.yearIndex,
      lastPruneDay: 1,
      lastPruneSeasonStartYear: base.clock.yearIndex - 1,
    };
    const unthinned = withBlock(base, 'strawberry', prunedPatch);
    const thinnedState = withBlock(base, 'strawberry', {
      ...prunedPatch,
      lastThinYearIndex: base.clock.yearIndex,
    });
    const seed = 'v6-f06';
    const unthinnedFactor = perennialBlockFactor(
      fieldOf(unthinned),
      unthinned.clock,
      seed,
    );
    const thinnedFactor = perennialBlockFactor(
      fieldOf(thinnedState),
      thinnedState.clock,
      seed,
    );
    expect(thinnedFactor).toBeGreaterThan(unthinnedFactor);
    expect(UNTHINNED_CROP_LOAD_UPLIFT_PCT).toBeGreaterThan(0);
  });

  test('F-07 owner-hours refusal names a callable tool', () => {
    const state = withBlock(funded(), 'apple');
    const capped: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          ...(state.extendedSystems?.wellbeing ?? {
            health: 100,
            consecutiveWorkDays: 0,
          }),
          fatigue: 0,
          stress: 0,
          sleepDebt: 0,
          workedHoursToday: 16,
        },
      },
    };
    const prune = findTool('prune_perennial_block');
    if (prune === undefined) throw new TypeError('missing prune tool');
    const refused = prune.invoke(capped, { fieldId: FIELD });
    expect(refused.code).toBe('OWNER_HOURS_EXCEEDED');
    const data = refused.data as { enablingTool?: string };
    expect(data.enablingTool).toBe('advance_one_day');
    expect(data.enablingTool).not.toBe('end_day');
  });

  test('F-08 bearing gate precedes frost and an explicit override is advertised', () => {
    const state = withBlock(buildStartingState(catalog), 'strawberry');
    const harvest = findTool('harvest_perennial_block');
    if (harvest === undefined) throw new TypeError('missing harvest tool');
    const refused = harvest.invoke(
      state,
      { fieldId: FIELD },
      { seed: 'perennial-provisional', catalog },
    );
    expect(refused.code).toBe('NOT_BEARING');
    expect(
      (refused.data as { ignoredArgs?: string[] }).ignoredArgs,
    ).toBeUndefined();
    const properties = (harvest.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'override')).toBe(true);
    expect(Object.hasOwn(properties, 'frost_override')).toBe(true);
  });

  test('F-09 yield description and status naming match the implementation', () => {
    const record = findTool('record_block_yield');
    const status = findTool('get_perennial_status');
    if (record === undefined || status === undefined) {
      throw new TypeError('missing perennial tools');
    }
    expect(record.description).not.toContain('ignored');
    expect(record.description).toContain('PRECONDITION_FAILED');
    const established = establishBlock(
      funded(),
      FIELD,
      'apple',
      'open_center',
      funded().clock,
    );
    if (!established.ok) throw new TypeError('establish failed');
    const block = (
      status.invoke(established.state, {}).data as {
        blocks: Array<Record<string, unknown>>;
      }
    ).blocks[0];
    expect(block?.['realizableMinusSalvageCents']).toBeDefined();
    expect(block?.['costVsRealizableValue']).toBeUndefined();
  });

  test('F-10 bearsWithinHorizon is not off by one for a two-year profile', () => {
    expect(
      perennialBearsWithinHorizon(
        { establishedYearIndex: 0 },
        { bearingAgeYears: 2 },
        1,
        0,
      ),
    ).toBe(false);
    expect(
      perennialBearsWithinHorizon(
        { establishedYearIndex: 0 },
        { bearingAgeYears: 1 },
        1,
        0,
      ),
    ).toBe(true);
  });

  test('F-11 registry and docs list all ten block tools', async () => {
    const names = perennialBlockToolEntries.map((entry) => entry.tool.name);
    expect(names.length).toBe(10);
    expect(names).toContain('sell_perennial_fruit');
    expect(names).toContain('dispose_perennial_fruit');
    expect(names).toContain('get_perennial_profiles');
    const crops = await Bun.file('lat.md/crops.md').text();
    expect(crops).toContain('sell_perennial_fruit');
    expect(crops).toContain('get_perennial_profiles');
  });

  test('F-12 detailedNavSync is the get_nav_breakdown readout path', () => {
    const state = buildStartingState(catalog);
    const nav = findTool('get_nav_breakdown');
    if (nav === undefined) throw new TypeError('missing nav breakdown tool');
    const result = nav.invoke(state, {});
    expect(result.code).toBe('OK');
    const detailed = detailedNavSync(state, state);
    expect(detailed.total).toBe(computeDetailedNav(state, state).total);
    expect((result.data as { totalCents?: number }).totalCents).toBe(
      detailed.total,
    );
  });
});
