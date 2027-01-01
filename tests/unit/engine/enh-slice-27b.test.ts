/** Batch slice 27b: automation Night seams, dryer settlement and rule binding. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  assetForRule,
  assetsForRuleKind,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import { phaseWindow } from '../../../src/farmbench/engine/clock.ts';
import { grainMoistureBandsForCrop } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  dryerBatchFuelGallons,
  planDryerBatch,
} from '../../../src/farmbench/engine/drying.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { AutomationRuleState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  drainageNightEffects,
  type FieldDrainage,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  dailyWeather,
  weatherForStateRead,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-27b]]
const catalog = await loadCatalogBundle();
const SEED = 'slice-27b';

function opening(): FarmState {
  return buildStartingState(catalog);
}

function firstHerd(state: FarmState) {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('opening state has no livestock');
  return herd;
}

function drainage(
  acres: number,
  overrides: Partial<FieldDrainage> = {},
): FieldDrainage {
  return {
    acres,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0,
    waterwayFraction: 0,
    ...overrides,
  };
}

/** Opening state plus one wet corn lot and a persisted dryer. */
function dryerState(
  options: {
    readonly lot?: Partial<FarmState['inventory'][number]>;
    readonly dryer?: FarmState['dryer'];
  } = {},
): FarmState {
  const base = opening();
  return {
    ...base,
    inventory: [
      {
        id: 'L-SLICE27B',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 20,
        grade: 'high moisture',
        wetHoldingHours: 0,
        wetHoldingLimitHours: 48,
        ...options.lot,
      },
    ],
    dryer: options.dryer ?? {
      id: 'DRYER-27B',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.02,
      airTemperatureC: 60,
      fuelGallonsAvailable: 100,
    },
  };
}

/** Night clock on a non-year-boundary day so no annual charge interferes. */
function nightClock(state: FarmState): FarmState['clock'] {
  return { ...state.clock, phase: 'night', day: 10 };
}

describe('slice 27b: grain dryer Night settlement', () => {
  test('GD NEW-01 a Night dry burns the persisted fuel tank', () => {
    const state = dryerState();
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const persisted = state.dryer;
    if (persisted === undefined) throw new TypeError('no persisted dryer');
    const night = phaseWindow('night');
    const availableHours = (night.endHour - night.startHour + 24) % 24;
    const targetPct = Math.min(
      grainMoistureBandsForCrop('corn').safeMaxPct ?? 15,
      20,
    );
    const plan = planDryerBatch(
      1_000,
      20,
      targetPct,
      {
        capacityBuPerHour: persisted.capacityBuPerHour,
        fuelLitresPerBu: persisted.fuelLitresPerBu,
      },
      availableHours,
    );
    const removedPct = (20 - targetPct) * (plan.acceptedBu / 1_000);
    const burned = dryerBatchFuelGallons(
      plan.acceptedBu,
      removedPct,
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    );
    expect(burned).toBeGreaterThan(0);
    expect(result.state.dryer?.fuelGallonsAvailable).toBeCloseTo(
      100 - burned,
      9,
    );

    const short = dryerState({
      dryer: {
        id: 'DRYER-SHORT',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: 60,
        fuelGallonsAvailable: 0.0001,
      },
    });
    const refused = applyAutomationEffect(
      short,
      'grain_dryer_controller',
      short.clock,
    );
    expect(refused.state).toBe(short);
    expect(refused.notes[0]?.code).toBe('AUTOMATION_NO_DRYER_FUEL');

    const untracked = dryerState({
      dryer: {
        id: 'DRYER-NO-TANK',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: 60,
      },
    });
    const dried = applyAutomationEffect(
      untracked,
      'grain_dryer_controller',
      untracked.clock,
    );
    expect(dried.state.dryer?.fuelGallonsAvailable).toBeUndefined();
  });

  test('GD NEW-03 an unserviced dryer is refused with no wear or posting', () => {
    for (const dryer of [
      {
        id: 'DRYER-OUT',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        outOfService: true,
      },
      {
        id: 'DRYER-ZERO',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        conditionPct: 0,
      },
    ]) {
      const state = dryerState({ dryer });
      const postings = state.ledger.postings.length;
      const cash = state.finance.cashCents;
      const result = applyAutomationEffect(
        state,
        'grain_dryer_controller',
        state.clock,
      );
      expect(result.state).toBe(state);
      expect(result.notes[0]?.code).toBe('AUTOMATION_DRYER_UNSERVICED');
      expect(result.notes[0]?.enablingTool).toBe('manage_storage');
      expect(result.state.ledger.postings).toHaveLength(postings);
      expect(result.state.finance.cashCents).toBe(cash);
    }
    const serviced = dryerState({
      dryer: {
        id: 'DRYER-OK',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        conditionPct: 100,
      },
    });
    expect(
      applyAutomationEffect(serviced, 'grain_dryer_controller', serviced.clock)
        .notes[0]?.code,
    ).toBe('AUTOMATION_GRAIN_DRIED');
  });

  test('GD NEW-05 metered dryer fuel posts to fuel_expense', () => {
    const state = dryerState();
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const posting = result.state.ledger.postings.at(-1);
    const entries = posting?.entries ?? [];
    expect(
      entries.some(
        (entry) =>
          entry.accountId === 'fuel_expense' && entry.direction === 'debit',
      ),
    ).toBe(true);
    expect(entries.some((entry) => entry.accountId === 'utilities')).toBe(
      false,
    );
  });
});

describe('slice 27b: automation Night bookkeeping', () => {
  test('F15-4 the Night execution log is recorded without a power seam', () => {
    const base = opening();
    const herd = firstHerd(base);
    const clock = nightClock(base);
    const state: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEED-27B',
              kind: 'auto_feeder',
              linkedId: herd.id,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
      automation: {
        rules: [
          {
            id: 'RULE-FEED-27B',
            kind: 'auto_feeder',
            herdId: herd.id,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    expect(state.extendedSystems?.power).toBeUndefined();
    const result = runNightAutomations(state, clock, SEED);
    expect(result.executions.length).toBeGreaterThan(0);
    expect(result.state.extendedSystems?.lastAutomationNight?.day).toBe(10);
    expect(
      result.state.extendedSystems?.lastAutomationNight?.executions.length,
    ).toBe(result.executions.length);

    const empty = runNightAutomations(
      { ...base, clock },
      clock,
      `${SEED}-empty`,
    );
    expect(empty.executions).toHaveLength(0);
    expect(empty.state.extendedSystems?.lastAutomationNight).toMatchObject({
      day: 10,
      executions: [],
    });
  });

  test('GAT-12: a power failure emits one POWER_UNAVAILABLE notice naming the recovery tool', () => {
    const base = opening();
    const clock = nightClock(base);
    const state: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
        automationAssets: {
          assets: [
            {
              id: 'AUTO-EGG-POWER',
              kind: 'egg_collector',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
      automation: {
        rules: [
          {
            id: 'RULE-POWER-27B',
            kind: 'overnight_work_continuation',
            assetId: 'AUTO-EGG-POWER',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const result = runNightAutomations(state, clock, SEED);
    const notices = result.state.notices.filter(
      (notice) => notice.code === 'POWER_UNAVAILABLE',
    );
    expect(notices).toHaveLength(1);
    // No generator is installed, so the only recovery path is to buy one.
    expect(notices[0]?.enablingTool).toBe('buy_automation');
  });

  test('GAT-08: a worn asset advisory names service_automation, not buy_automation', () => {
    const base = opening();
    const clock = nightClock(base);
    const worn: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-EGG-WORN',
              kind: 'egg_collector',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 0,
            },
          ],
        },
      },
      automation: {
        rules: [
          {
            id: 'RULE-WORN-27B',
            kind: 'overnight_work_continuation',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const result = runNightAutomations(worn, clock, SEED);
    const advisory = result.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory?.message).toContain('service_automation');
    expect(advisory?.message).not.toContain('buy_automation');
    expect(noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT')).toBe(
      'service_automation',
    );
  });

  test('F15-1 a shared rule kind with several assets is not bound silently', () => {
    const base = opening();
    const clock = nightClock(base);
    const state: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-SCRAPER-27B',
              kind: 'auto_scraper',
              linkedId: 'H-1',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'AUTO-EGG-27B',
              kind: 'egg_collector',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(
      assetsForRuleKind(state, 'overnight_work_continuation'),
    ).toHaveLength(2);
    expect(assetForRule(state, 'overnight_work_continuation')).toBeUndefined();
    expect(assetForRule(state, 'overnight_work_continuation', 'H-1')?.id).toBe(
      'AUTO-SCRAPER-27B',
    );
    const explicit = assetForRule(
      state,
      'overnight_work_continuation',
      undefined,
      'AUTO-EGG-27B',
    );
    expect(explicit?.id).toBe('AUTO-EGG-27B');

    const rule: AutomationRuleState = {
      id: 'RULE-OVERNIGHT-27B',
      kind: 'overnight_work_continuation',
      enabled: true,
      createdYearIndex: 0,
      createdDay: 1,
    };
    const ambiguous = runNightAutomations(
      { ...state, automation: { rules: [rule] } },
      clock,
      SEED,
    );
    expect(
      ambiguous.executions.some((entry) =>
        entry.reason.startsWith('asset_executed'),
      ),
    ).toBe(false);
    const advisory = ambiguous.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory?.message).toContain('assetId');
    expect(advisory?.message).toContain('AUTO-EGG-27B');

    const bound = runNightAutomations(
      {
        ...state,
        automation: {
          rules: [{ ...rule, assetId: 'AUTO-EGG-27B' }],
        },
      },
      clock,
      SEED,
    );
    expect(
      bound.executions.filter((entry) =>
        entry.reason.startsWith('asset_executed'),
      ),
    ).toHaveLength(1);
  });
});

describe('slice 27b: drainage and egg traceability', () => {
  test('F78 NEW-01 drainage Night follows the run climate regime', () => {
    const seed = 'slice-27b-drainage';
    const base = opening();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('opening state has no field');
    // A non-zero wet-spot fraction is what makes ponding (and therefore the
    // rain path) observable; with none the pond depth is always zero.
    const fieldDrainage = drainage(field.acres, { wetSpotFraction: 0.25 });
    const drainageField = { ...field, drainage: fieldDrainage };
    const wetClimate: FarmState['climate'] = {
      regime: {
        id: 'R-WET-27B',
        regimeId: 'wet',
        kind: 'wet',
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 2,
        endsDay: 365,
        severity: 1,
      },
    };
    let day = -1;
    let regimePondMm = 0;
    let rawPondMm = 0;
    for (let candidate = 2; candidate <= 365; candidate += 1) {
      const raw = dailyWeather(seed, candidate).precipMm;
      const regimePrecip =
        weatherForStateRead({
          seed,
          climate: wetClimate,
          yearIndex: 0,
          day: candidate,
        })?.precipMm ?? raw;
      const pondFor = (precipMm: number) =>
        drainageNightEffects(fieldDrainage, {
          waterMm: drainageField.soil.waterMm,
          fieldCapacityMm: drainageField.soil.fieldCapacityMm,
          runoffMm: precipMm,
          infiltrationMmPerDay:
            fieldDrainage.tile?.drainageCoefficientMmPerDay ?? 0,
          rainMm: precipMm,
          yardRunoffTowardDitch: false,
          contained: true,
          years: 0,
        }).pondDepthMm;
      const regimePond = pondFor(regimePrecip);
      const rawPond = pondFor(raw);
      if (regimePond !== rawPond) {
        day = candidate;
        regimePondMm = regimePond;
        rawPondMm = rawPond;
        break;
      }
    }
    expect(day).toBeGreaterThan(1);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'night', day },
      climate: wetClimate,
      fields: [drainageField],
      extendedSystems: {
        ...base.extendedSystems,
        infrastructure: { assets: [] },
      },
    };
    const result = runNightAutomations(state, state.clock, seed);
    expect(result.state.fields[0]?.drainage?.pondDepthMm).toBe(regimePondMm);
    expect(result.state.fields[0]?.drainage?.pondDepthMm).not.toBe(rawPondMm);
  });

  test('EG-F02 an automated egg lot carries its herd origin', () => {
    const base = opening();
    const first = {
      ...firstHerd(base),
      id: 'H-LAY-A',
      speciesId: 'layer',
      head: 100,
      productUnits: 60,
    };
    const second = { ...first, id: 'H-LAY-B' };
    const state: FarmState = {
      ...base,
      livestock: [first, second],
      inventory: [],
    };
    const linked = applyAutomationEffect(
      state,
      'egg_collector',
      state.clock,
      first.id,
    );
    const linkedLot = linked.state.inventory.find((item) =>
      item.id.startsWith('AUTO-EGG'),
    );
    expect(linkedLot?.origin).toEqual({
      herdId: first.id,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });

    const unlinked = applyAutomationEffect(state, 'egg_collector', state.clock);
    const farmWideLot = unlinked.state.inventory.find((item) =>
      item.id.startsWith('AUTO-EGG-all'),
    );
    expect(farmWideLot?.origin?.herdId).toBe(
      `AUTO-EGG:${first.id}+${second.id}`,
    );
  });
});
