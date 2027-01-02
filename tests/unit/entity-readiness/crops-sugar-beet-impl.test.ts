/** Entity-readiness regressions for the sugar-beet findings F-01..F-12. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../../src/farmbench/core/calendar.ts';
import { harvestDelayDays } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  advanceStoredCropQuality,
  rootHoldingAlerts,
  rootHoldingDays,
  sugarBeetQuality,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../../src/farmbench/engine/markets.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-sugar-beet]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}
function invoke(name: string, state: FarmState, args: unknown) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog: requireCatalog(),
    seed: 'sugar-beet-impl-test',
  });
}
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}
function clockAt(yearIndex: number, day: number) {
  return {
    yearIndex,
    day,
    phase: 'night' as const,
    ticks: yearIndex * 365 * 4 + (day - 1) * 4,
  };
}

function sugarBeetStand(): FarmState['fields'][number]['cropStand'] {
  const stand = createCropStand({
    cropId: 'sugar_beet',
    baseTempC: 4.4,
    upperTempC: 30,
    gddTarget: 2800,
    plantingDay: 41,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 35,
    yieldUnit: 't',
  });
  return {
    ...stand,
    qualityHistory: [
      {
        day: 150,
        yearIndex: 0,
        tickCount: 1,
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        dailyQuality: 0.9,
        growthGdd: 2800,
      },
    ],
  };
}

function beetLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-BEET-IMPL',
    productId: 'sugar_beet',
    quantity: 100,
    unit: 't',
    valueCents: 480_000,
    grade: 'US No. 1',
    settledValueFactor: 1,
    ...overrides,
  };
}

describe('F-01 harvest delay clock starts at the later of maturity and window open', () => {
  test('a lot lifted on Sep 20 is not delayed; Nov 15 is 56 days late', () => {
    const stand = sugarBeetStand();
    if (stand === undefined) throw new Error('stand missing');
    const openDay = runDayFromCalendarDate(9, 20);
    const closeDay = runDayFromCalendarDate(11, 15);
    expect(harvestDelayDays(stand, clockAt(0, openDay))).toBe(0);
    expect(harvestDelayDays(stand, clockAt(0, closeDay))).toBe(
      closeDay - openDay,
    );
  });

  test('a late planting that matures after the window keeps its maturity clock', () => {
    const stand = sugarBeetStand();
    if (stand === undefined) throw new Error('stand missing');
    const baseRecord = stand.qualityHistory[0];
    if (baseRecord === undefined) throw new Error('quality history missing');
    const late = {
      ...stand,
      qualityHistory: [{ ...baseRecord, day: 230, growthGdd: 2800 }],
    };
    expect(harvestDelayDays(late, clockAt(0, 230))).toBe(0);
    expect(harvestDelayDays(late, clockAt(0, 260))).toBe(30);
  });
});

describe('F-04 nightly sugar/tare decay is incremental, not compounding', () => {
  test('30 nights in a protected clamp loses ~0.45 pp sugar, not ~7 pp', () => {
    const lot = beetLot({
      storageQuality: {
        cropId: 'sugar_beet',
        handlingClass: 'root',
        storability: 0.92,
        storedYearIndex: 0,
        storedDay: 1,
        sugarContentPct: 0.165,
        tarePct: 0.06,
        clampCondition: 'protected',
      },
    });
    let next = lot;
    for (let day = 2; day <= 31; day += 1) {
      next = advanceStoredCropQuality(
        [next],
        clockAt(0, day),
      )[0] as InventoryLotState;
    }
    const sugarPct = (next.storageQuality?.sugarContentPct ?? 0) * 100;
    expect(sugarPct).toBeCloseTo(16.05, 2);
    expect(next.grade).toBe('US No. 1');
  });
});

describe('F-05 holding past clampHoldDays accelerates spoilage', () => {
  const lotFor = (clampHoldDays: number): InventoryLotState =>
    beetLot({
      id: `L-HOLD-${clampHoldDays}`,
      storageQuality: {
        cropId: 'sugar_beet',
        handlingClass: 'root',
        storability: 0.92,
        storedYearIndex: 0,
        storedDay: 1,
        sugarContentPct: 0.165,
        tarePct: 0.06,
        clampCondition: 'protected',
        clampHoldDays,
      },
    });

  test('a lot held past its 10-day clamp loses more sugar than one held 30 days', () => {
    const shortHold = advanceStoredCropQuality(
      [lotFor(10)],
      clockAt(0, 41),
    )[0] as InventoryLotState;
    const longHold = advanceStoredCropQuality(
      [lotFor(30)],
      clockAt(0, 41),
    )[0] as InventoryLotState;
    expect(shortHold.storageQuality?.sugarContentPct ?? 0).toBeLessThan(
      longHold.storageQuality?.sugarContentPct ?? 0,
    );
    expect(shortHold.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(
      longHold.storageQuality?.storageLossPct ?? 0,
    );
  });

  test('inside the window the overrun factor is neutral', () => {
    const atWindow = advanceStoredCropQuality(
      [lotFor(20)],
      clockAt(0, 21),
    )[0] as InventoryLotState;
    const noHold = advanceStoredCropQuality(
      [
        beetLot({
          storageQuality: {
            cropId: 'sugar_beet',
            handlingClass: 'root',
            storability: 0.92,
            storedYearIndex: 0,
            storedDay: 1,
            sugarContentPct: 0.165,
            tarePct: 0.06,
            clampCondition: 'protected',
          },
        }),
      ],
      clockAt(0, 21),
    )[0] as InventoryLotState;
    expect(atWindow.storageQuality?.storageLossPct).toBeCloseTo(
      noHold.storageQuality?.storageLossPct ?? 0,
      9,
    );
  });
});

describe('F-06 field status publishes sugar-beet N stress, next tool and bulk dates', () => {
  test('an N-limited beet stand shows nitrogenStress and fertilise_field', () => {
    const base = buildStartingState(requireCatalog());
    const stand = sugarBeetStand();
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: stand,
              soil: { ...field.soil, nitrogenKgHa: 5 },
            }
          : field,
      ),
    };
    const result = invoke('get_field_status', state, {
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('OK');
    const row = (dataOf(result)['fields'] as Record<string, unknown>[])[0];
    expect(typeof row?.['nitrogenStress']).toBe('number');
    expect(row?.['nitrogenStress']).toBeGreaterThan(0.25);
    expect(row?.['nextEnablingTool']).toBe('fertilise_field');
    expect(typeof row?.['predictedBulkingDay']).toBe('number');
    expect(typeof row?.['predictedMaturityDay']).toBe('number');
    const sugar = row?.['sugarBeetQuality'] as Record<string, unknown>;
    expect(typeof sugar?.['predictedMaturityDay']).toBe('number');
  });
});

describe('F-09 excess-N penalty uses the catalog 150 lb/ac reference converted to kg/ha', () => {
  test('150 lb/ac (=168.1 kg/ha) shows no excess-N sugar penalty', () => {
    const atReference = sugarBeetQuality({
      cumulativeQuality: 0.8,
      soilNitrogenKgHa: 150 * 1.12085,
      soilWaterFraction: 0.6,
      daysDelayed: 0,
    });
    expect(atReference.sugarContentPct).toBeCloseTo(16.5, 6);
    const over = sugarBeetQuality({
      cumulativeQuality: 0.8,
      soilNitrogenKgHa: 250,
      soilWaterFraction: 0.6,
      daysDelayed: 0,
    });
    expect(over.sugarContentPct).toBeLessThan(atReference.sugarContentPct);
  });
});

describe('F-10 root holding window exposes the full band and coop enabling tool', () => {
  test('rootHoldingDays publishes the 10-30 day band', () => {
    const band = rootHoldingDays('sugar_beet');
    expect(band.days).toBe(20);
    expect(band.minDays).toBe(10);
    expect(band.maxDays).toBe(30);
  });

  test('holding alerts point a coop crop at sign_marketing_contract', () => {
    const lot = beetLot({
      storageQuality: {
        cropId: 'sugar_beet',
        handlingClass: 'root',
        storability: 0.92,
        storedYearIndex: 0,
        storedDay: 1,
        sugarContentPct: 0.165,
        tarePct: 0.06,
      },
    });
    const alerts = rootHoldingAlerts([lot], clockAt(0, 33));
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]?.enablingTool).toBe('sign_marketing_contract');
  });
});

describe('F-03 forward/co-op delivery applies the root storage dock', () => {
  test('a wet-clamp US No.1 beet contract pays less than the locked contract price', () => {
    const base = buildStartingState(requireCatalog());
    const signed = signForwardContract(base, {
      cropId: 'sugar_beet',
      buyer: 'coop_contract',
      quantity: 100,
      unit: 't',
      basePriceCentsPerUnit: 4800,
      deliveryDay: 2,
      deliverySlot: 'evening',
    });
    if (signed.code !== 'OK') throw new Error(signed.code);
    const state: FarmState = {
      ...signed.state,
      inventory: [
        beetLot({
          id: 'L-BEET-CONTRACT',
          valueCents: 480_000,
          storageQuality: {
            cropId: 'sugar_beet',
            handlingClass: 'root',
            storability: 0.92,
            storedYearIndex: 0,
            storedDay: 1,
            sugarContentPct: 0.165,
            tarePct: 0.06,
            clampCondition: 'wet',
          },
        } as InventoryLotState),
      ],
    };
    const next = settleDueForwardContracts(
      state,
      { ...state.clock, day: 2, phase: 'evening' },
      requireCatalog().grainHandling,
    );
    const contract = next.market?.contracts?.[0] as
      | ForwardMarketingContract
      | undefined;
    expect(contract?.status).toBe('settled');
    const revenue = contract?.settlementCents ?? 0;
    // Locked contract value is 480,000c; the wet clamp dock caps it at <= 93%.
    expect(revenue).toBeGreaterThan(0);
    expect(revenue).toBeLessThan(480_000);
  });
});

describe('F-07 a beet lifter can be bought after the current lifting window closes', () => {
  const stateAt = (day: number): FarmState => {
    const base = buildStartingState(requireCatalog());
    return {
      ...base,
      clock: { ...base.clock, day, ticks: (day - 1) * 4 },
      finance: { ...base.finance, cashCents: 50_000_000 },
      machinery: { ...base.machinery, operatorQualifiedTiers: ['T3'] },
    };
  };

  test('a day-300 purchase is accepted for next season', () => {
    const result = invoke('buy_machine', stateAt(300), {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
  });
});

describe('F-02 a state-derived sugar-beet value factor above 1 raises the payable', () => {
  test('a 21% sugar / 4% tare lot settles above the US No.1 quote', () => {
    const priced = settledLotPriceCents({
      quantity: 100,
      valueCents: 576_000,
      settledValueFactor: 1.2,
      stateDerivedValueFactor: true,
      cropId: 'sugar_beet',
      lotId: 'L-HIGH-SUGAR',
      basePriceCentsPerUnit: 4800,
      marketPriceCentsPerUnit: 4800,
      grade: 'US No. 1',
      hasStateSignedBuyer: true,
    });
    expect(priced.priceCentsPerUnit).toBeGreaterThan(4800);
    expect(priced.priceCentsPerUnit).toBeLessThanOrEqual(5760);
  });
});

describe('F-08 sugar-beet enabling tools are registered', () => {
  test('the crop guide publishes only live enabling tools', () => {
    const base = buildStartingState(requireCatalog());
    const stand = sugarBeetStand();
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, cropStand: stand } : field,
      ),
    };
    const json = JSON.stringify(
      invoke('get_crop_guide', state, { crop: 'sugar_beet' }).data,
    );
    expect(json).not.toContain('sign_forward_contract');
    expect(json).toContain('sign_marketing_contract');
  });
});

describe('F-11 sugar-beet weather/phenology helpers have no dead export', () => {
  test('weatherYearFor is no longer exported; advanceStandDayWithClimate exists', async () => {
    const weather = await import('../../../src/farmbench/engine/weather.ts');
    const phenology = await import(
      '../../../src/farmbench/engine/phenology.ts'
    );
    expect('weatherYearFor' in weather).toBe(false);
    expect(typeof phenology.advanceStandDayWithClimate).toBe('function');
  });
});

describe('F-12 sugar-beet GDD target aligns with the Sep 20-Nov 15 window', () => {
  const gddAt = (plantDay: number, endDay: number, seed = 'farmbench') => {
    let total = 0;
    for (let day = plantDay; day <= endDay; day += 1) {
      const weather = dailyWeather(seed, day);
      total += gddForDay(4.4, weather.tMinC, weather.tMaxC, 30);
    }
    return total;
  };

  test('early-April reaches 0.95 x 2800 inside the window; mid-May misses it', () => {
    const target = 2800;
    const early = runDayFromCalendarDate(4, 10);
    const midMay = runDayFromCalendarDate(5, 15);
    const windowOpen = runDayFromCalendarDate(9, 20);
    const windowClose = runDayFromCalendarDate(11, 15);
    const earlyMaturity = (() => {
      let total = 0;
      for (let day = early; day <= windowClose; day += 1) {
        const weather = dailyWeather('farmbench', day);
        total += gddForDay(4.4, weather.tMinC, weather.tMaxC, 30);
        if (total >= target * 0.95) return day;
      }
      return null;
    })();
    expect(earlyMaturity).not.toBeNull();
    expect(earlyMaturity as number).toBeGreaterThanOrEqual(windowOpen);
    expect(gddAt(midMay, windowClose)).toBeLessThan(target * 0.95);
  });
});
