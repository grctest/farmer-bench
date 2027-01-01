/**
 * Sales-readiness v2 limit-order price provenance: crop base prices resolve
 * to a provisional register row, resting orders expose a discovery surface,
 * limit and stop orders fill at the Night close into real cash, and the
 * provider schema is closed.
 */
import { describe, expect, test } from 'bun:test';
import {
  CATALOG_CROP_BASE_PRICES,
  cropBasePriceConstantId,
} from '../../../src/farmbench/catalog/crop-base-prices.ts';
import {
  assertCropBasePricesRegistered,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import {
  assertProvisionalEstimate,
  PROVISIONAL_REGISTER,
  provisionalNumericValue,
} from '../../../src/farmbench/catalog/provisional.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { settleLimitOrdersNight } from '../../../src/farmbench/engine/market-system.ts';
import {
  catalogMarketBasePriceProvenance,
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  marketPriceProvenance,
} from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  catalogProvenanceRegister,
  catalogProvenanceTag,
} from '../../../src/farmbench/validity/catalog-provenance.ts';

const catalog = await loadCatalogBundle();

function cornLot(id: string, quantity = 1_000): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: 400_000,
    grade: 'US No. 2',
    moisturePct: 14,
  } as FarmState['inventory'][number];
}

function withCornLot(
  state: FarmState,
  lot = cornLot('L-LIMIT-V2-CORN'),
): FarmState {
  return { ...state, inventory: [lot, ...state.inventory] };
}

describe('crop base-price provenance is register-backed', () => {
  test('every catalog base price has a provisional register row with matching value', () => {
    expect(CATALOG_CROP_BASE_PRICES.length).toBeGreaterThan(0);
    const byId = new Map(
      PROVISIONAL_REGISTER.map((row) => [row.constantId, row]),
    );
    for (const crop of CATALOG_CROP_BASE_PRICES) {
      const constantId = cropBasePriceConstantId(crop.cropId);
      const row = byId.get(constantId);
      if (row === undefined) throw new Error(`missing row ${constantId}`);
      assertProvisionalEstimate(row);
      expect(provisionalNumericValue(row)?.number).toBe(crop.amountCents);
      expect(catalogProvenanceTag(constantId)).not.toBe('untagged');
    }
    const register = catalogProvenanceRegister({ limit: 500 });
    expect(
      register.constants.some((row) => row.id === 'crop-base-price-corn'),
    ).toBe(true);
    expect(() =>
      assertCropBasePricesRegistered(catalog.crops.crops),
    ).not.toThrow();
  });

  test('a missing or drifted crop register row fails bundle validation', () => {
    const crops = catalog.crops.crops.filter((crop) => crop.id === 'corn');
    expect(() => assertCropBasePricesRegistered(crops, [])).toThrow(
      /no provisional register row/,
    );
    const drifted = PROVISIONAL_REGISTER.map((row) =>
      row.constantId === 'crop-base-price-corn'
        ? {
            ...row,
            value: '999',
            numeric: { number: 999, unit: row.unit ?? '', text: '999' },
          }
        : row,
    );
    expect(() => assertCropBasePricesRegistered(crops, drifted)).toThrow(
      /does not match provisional register/,
    );
  });

  test('market base price provenance resolves to the registered crop row', () => {
    const provenance = catalogMarketBasePriceProvenance('corn');
    expect(provenance.sourceId).toBe('crop-base-price-corn');
    expect(provenance.provenanceRegistered).toBe(true);
    const fallback = createMarketState();
    expect(fallback.pricesCents['corn']).toBe(460);
    expect(marketPriceProvenance(fallback, 'corn').sourceId).toBe(
      'crop-base-price-corn',
    );
    expect(DEFAULT_PRICE_PROFILES['corn']?.basePriceCents).toBe(460);
  });
});

describe('resting-order observation discovery and provenance labels', () => {
  test('observation names the resting-order tools before any order exists', () => {
    const state = buildStartingState(catalog);
    const observation = buildObservation(state);
    expect(observation.sales?.limitOrders).toEqual({
      placeTool: 'place_limit_order',
      amendTool: 'amend_limit_order',
      cancelTool: 'cancel_limit_order',
      fillsAt: 'night_close',
    });
  });

  test('saleable lots publish source labels and the trimmed-row hint', () => {
    const base = buildStartingState(catalog);
    const many: FarmState = {
      ...base,
      inventory: Array.from({ length: 6 }, (_, index) =>
        cornLot(`L-LOTS-${index}`, 10),
      ),
    };
    const observation = buildObservation(many);
    expect(observation.sales?.saleableLotsDropped).toBeGreaterThan(0);
    expect(observation.sales?.inventoryLookupTool).toBe('get_inventory');
    const row = observation.sales?.saleableLots?.[0];
    expect(row?.priceSourceId).toBe('crop-base-price-corn');
    expect(row?.priceSourceLabel).toBeDefined();
    expect(row?.priceSourceConfidence).toBeDefined();
    expect(row?.provenanceRegistered).toBe(true);
  });
});

describe('limit and stop orders fill at the Night close', () => {
  test('limit order placement is intent-only and the schema is closed', async () => {
    const run = await createRun({ seed: 'limit-v2-intent' });
    const session = createSession(run);
    const tool = findTool('place_limit_order');
    expect(tool?.inputSchema?.['additionalProperties']).toBe(false);
    const before = session.run.state.finance.cashCents;
    const placed = await invokeTool(session, 'place_limit_order', {
      productId: 'corn',
      quantity: 100,
      priceCents: 1,
      expiresDay: 30,
    });
    expect(placed.code).toBe('OK');
    expect((placed.data as { cashEffectCents?: number }).cashEffectCents).toBe(
      0,
    );
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('a day-365 late-season lot fills at the engine close with real cash', async () => {
    const state = withCornLot(buildStartingState(catalog));
    const yearEnd: FarmState = {
      ...state,
      clock: { ...state.clock, day: 365, phase: 'night' },
      scheduled: [
        ...state.scheduled,
        {
          id: 'SCHED-V2-365',
          dueDay: 365,
          dueYearIndex: 0,
          kind: 'limit_order',
          amountCents: 1,
          productId: 'corn',
          quantity: 1_000,
          inventoryLotId: 'L-LIMIT-V2-CORN',
        },
      ],
    };
    const cashBefore = yearEnd.finance.cashCents;
    const filled = settleLimitOrdersNight(yearEnd, yearEnd.clock);
    expect(
      filled.notices.some(
        (notice) =>
          notice.code === 'LIMIT_ORDER_FILLED' &&
          notice.id === 'NOTICE-LIMIT-FILLED-SCHED-V2-365',
      ),
    ).toBe(true);
    expect(filled.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(filled.inventory.some((lot) => lot.id === 'L-LIMIT-V2-CORN')).toBe(
      false,
    );
    expect(() => assertLedgerBalanced(filled.ledger)).not.toThrow();
  });

  test('a tiny low-notional fill whose friction rounds to zero posts a balanced ledger', () => {
    const state = withCornLot(buildStartingState(catalog), {
      ...cornLot('L-TINY-V2', 1),
      productId: 'dry_bean',
    } as FarmState['inventory'][number]);
    const resting: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'night' },
      scheduled: [
        ...state.scheduled,
        {
          id: 'SCHED-V2-TINY',
          dueDay: 365,
          dueYearIndex: 0,
          kind: 'limit_order',
          amountCents: 1,
          productId: 'dry_bean',
          quantity: 1,
          inventoryLotId: 'L-TINY-V2',
        },
      ],
    };
    const filled = settleLimitOrdersNight(resting, resting.clock);
    expect(
      filled.notices.some((notice) => notice.code === 'LIMIT_ORDER_FILLED'),
    ).toBe(true);
    expect(() => assertLedgerBalanced(filled.ledger)).not.toThrow();
  });

  test('a stop order parks, cancels, and fills when the close falls to its trigger', async () => {
    const run = await createRun({ seed: 'stop-v2-flow' });
    const lot = cornLot('L-STOP-V2-CORN');
    const session = createSession({
      ...run,
      state: withCornLot(run.state, lot),
    });
    const placed = await invokeTool(session, 'place_stop_order', {
      inventoryLotId: lot.id,
      productId: 'corn',
      quantity: 1_000,
      priceCents: 10_000,
      expiresDay: 30,
    });
    expect(placed.code).toBe('OK');
    const orderId = (placed.data as { id: string }).id;
    expect(
      session.run.state.scheduled.some(
        (item) => item.id === orderId && item.kind === 'stop_order',
      ),
    ).toBe(true);

    const amended = await invokeTool(session, 'amend_limit_order', {
      orderId,
      priceCents: 5_000,
    });
    expect(amended.code).toBe('OK');

    const settleState: FarmState = {
      ...session.run.state,
      clock: { ...session.run.state.clock, phase: 'night' },
    };
    const settled = settleLimitOrdersNight(settleState, settleState.clock);
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'STOP_ORDER_FILLED' &&
          notice.id === `NOTICE-STOP-FILLED-${orderId}`,
      ),
    ).toBe(true);
    expect(settled.inventory.some((item) => item.id === lot.id)).toBe(false);
    expect(() => assertLedgerBalanced(settled.ledger)).not.toThrow();
  });

  test('a stop order whose trigger is not reached stays resting and can be cancelled', async () => {
    const run = await createRun({ seed: 'stop-v2-resting' });
    const lot = cornLot('L-STOP-V2-REST');
    const session = createSession({
      ...run,
      state: withCornLot(run.state, lot),
    });
    const placed = await invokeTool(session, 'place_stop_order', {
      inventoryLotId: lot.id,
      productId: 'corn',
      quantity: 1_000,
      priceCents: 1,
      expiresDay: 30,
    });
    expect(placed.code).toBe('OK');
    const orderId = (placed.data as { id: string }).id;
    const settleState: FarmState = {
      ...session.run.state,
      clock: { ...session.run.state.clock, phase: 'night' },
    };
    const settled = settleLimitOrdersNight(settleState, settleState.clock);
    expect(settled.scheduled.some((item) => item.id === orderId)).toBe(true);
    expect(settled.inventory.some((item) => item.id === lot.id)).toBe(true);

    const cancelSession = createSession({
      ...run,
      state: { ...settled, clock: session.run.state.clock },
    });
    const cancelled = await invokeTool(cancelSession, 'cancel_limit_order', {
      orderId,
    });
    expect(cancelled.code).toBe('OK');
    expect(
      cancelSession.run.state.scheduled.some((item) => item.id === orderId),
    ).toBe(false);
  });
});
