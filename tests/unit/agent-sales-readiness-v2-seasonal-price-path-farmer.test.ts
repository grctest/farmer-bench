/**
 * Regression coverage for the seasonal-price-path sales-readiness lens:
 * unprovenanced seasonal calibration, catalog quote units, the published
 * book-value payable ceiling, the limit-order schema's readOnly flag and the
 * get_market_prices crop scoping/readOnly surface.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import { cropCalendarWindow } from '../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  MARKET_SEASONAL_CALIBRATION,
  MARKET_SEASONAL_CALIBRATION_IDS,
} from '../../src/farmbench/catalog/market-calibration.ts';
import { PROVISIONAL_REGISTER } from '../../src/farmbench/catalog/provisional.ts';
import {
  findSource,
  SOURCE_REGISTER,
} from '../../src/farmbench/catalog/source-register.ts';
import { runDayFromCalendarDate } from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import * as markets from '../../src/farmbench/engine/markets.ts';
import {
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  marketPriceUnit,
  spotQuoteForLot,
} from '../../src/farmbench/engine/markets.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const harvestLot = {
  id: 'L-SEASONAL-CORN',
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 460_000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 1000,
  },
};

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

async function sessionWithLot(day = 1) {
  const run = await createRun({ seed: '1' });
  const state = {
    ...run.state,
    clock: clockAtTick((day - 1) * 4 + 2),
    inventory: [...run.state.inventory, harvestLot],
  };
  return createSession({ ...run, state });
}

describe('seasonal calibration provenance', () => {
  test('calibration constants are registered as provisional and source rows', () => {
    const provisionalIds = new Set(
      PROVISIONAL_REGISTER.map((row) => row.constantId),
    );
    for (const id of Object.values(MARKET_SEASONAL_CALIBRATION_IDS)) {
      expect(provisionalIds.has(id)).toBe(true);
      expect(findSource(SOURCE_REGISTER, id)).not.toBeNull();
    }
    expect(MARKET_SEASONAL_CALIBRATION.commonDailyVolatility).toBe(0.006);
    expect(MARKET_SEASONAL_CALIBRATION.cropDailyVolatility).toBe(0.012);
    expect(MARKET_SEASONAL_CALIBRATION.meanReversion).toBe(0.12);
    expect(MARKET_SEASONAL_CALIBRATION.preHarvestPremium).toBe(0.04);
    expect(MARKET_SEASONAL_CALIBRATION.harvestDiscount).toBe(0.1);
  });

  test('harvest peak days sit inside the catalog harvest window', () => {
    for (const crop of requireCatalog().crops.crops) {
      if (crop.harvest.kind !== 'date_range') continue;
      const marketKey =
        crop.id === 'winter_wheat'
          ? 'wheat'
          : crop.id === 'corn_early'
            ? 'corn'
            : crop.id;
      const profile = DEFAULT_PRICE_PROFILES[marketKey];
      if (profile === undefined) continue;
      const start = runDayFromCalendarDate(
        crop.harvest.window.start.month,
        crop.harvest.window.start.day,
      );
      const end = cropCalendarWindow(crop.harvest.window).endDay;
      expect(profile.harvestPeakDay).toBeGreaterThanOrEqual(start);
      expect(profile.harvestPeakDay).toBeLessThanOrEqual(end);
    }
  });
});

describe('catalog quote units', () => {
  test('createMarketState carries catalog units for value-unit crops', () => {
    const market = createMarketState({
      pumpkin: 4,
      dry_bean: 35,
      potato: 1_200,
      sugar_beet: 4_800,
      alfalfa: 15_000,
    });
    expect(marketPriceUnit('pumpkin', market.priceProfiles)).toBe('lb');
    expect(marketPriceUnit('dry_bean', market.priceProfiles)).toBe('lb');
    expect(marketPriceUnit('potato', market.priceProfiles)).toBe('cwt');
    expect(marketPriceUnit('sugar_beet', market.priceProfiles)).toBe('t');
    expect(marketPriceUnit('alfalfa', market.priceProfiles)).toBe('t');
  });
});

describe('book-value payable ceiling', () => {
  test('get_spot_quote publishes bookValueCentsPerUnit and maxPayableCentsPerUnit', async () => {
    const session = await sessionWithLot();
    const state = session.run.state;
    const quote = spotQuoteForLot(state, harvestLot.id);
    expect(quote.bookValueCentsPerUnit).toBe(460);
    expect(quote.maxPayableCentsPerUnit).toBe(quote.priceCentsPerUnit);
    expect(quote.maxPayableCentsPerUnit).toBeLessThanOrEqual(
      quote.marketQuoteCentsPerUnit,
    );

    const toolQuote = await invokeTool(session, 'get_spot_quote', {
      lotId: harvestLot.id,
    });
    expect(toolQuote.code).toBe('OK');
    const data = toolQuote.data as Record<string, unknown>;
    expect(data.bookValueCentsPerUnit).toBe(460);
    expect(typeof data.maxPayableCentsPerUnit).toBe('number');
  });
});

describe('place_limit_order published schema', () => {
  test('priceCents is a writable input and a schema-following call parks an order', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'place_limit_order',
    )?.inputSchema;
    const properties = ((schema?.['properties'] as
      | Record<string, Record<string, unknown>>
      | undefined) ?? {})['priceCents'];
    expect(properties?.['readOnly']).toBeUndefined();
    expect(properties?.['type']).toBe('number');

    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const placed = await invokeTool(session, 'place_limit_order', {
      crop: 'corn',
      quantity: 100,
      priceCents: 500,
    });
    expect(placed.code).toBe('OK');
    expect(
      session.run.state.scheduled.some((row) => row.kind === 'limit_order'),
    ).toBe(true);
  });
});

describe('get_market_prices surface', () => {
  test('is readOnly and supports crop-scoped payloads', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const scoped = await invokeTool(session, 'get_market_prices', {
      crop: 'corn',
    });
    expect(scoped.code).toBe('OK');
    const data = scoped.data as Record<string, Record<string, unknown>>;
    expect(Object.keys(data.pricesCents ?? {})).toEqual(['corn']);
    expect(Object.keys(data.priceProfiles ?? {})).toEqual(['corn']);
    const entry = findTool('get_market_prices');
    expect(entry?.readOnly).toBe(true);
  });
});

describe('seasonal path quote units', () => {
  test('BASE_PRICES_CENTS dead alias stays removed', () => {
    expect('BASE_PRICES_CENTS' in markets).toBe(false);
  });
  test('spot quote exposes aligned market and payable field names', async () => {
    const session = await sessionWithLot();
    const quote = await invokeTool(session, 'get_spot_quote', {
      lotId: harvestLot.id,
    });
    expect(quote.code).toBe('OK');
    const data = quote.data as Record<string, unknown>;
    expect(data.marketQuoteCentsPerUnit).toBe(data.marketPriceCentsPerUnit);
    expect(data.effectivePriceCentsPerUnit).toBe(data.priceCentsPerUnit);
    expect(data.maxPayableCentsPerUnit).toBe(data.effectivePriceCentsPerUnit);
  });
  test('corn harvest discount stays inside the crop-year harvest window', () => {
    expect(DEFAULT_PRICE_PROFILES['corn']?.harvestPeakDay).toBe(225);
    expect(runDayFromCalendarDate(9, 20)).toBeLessThanOrEqual(225);
    expect(runDayFromCalendarDate(11, 10)).toBeGreaterThanOrEqual(225);
  });
});
