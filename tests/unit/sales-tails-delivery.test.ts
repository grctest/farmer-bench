/** Seeded delivery-enforcement and miss-cash counterfactuals. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  applyDeliveryWindowMisses,
  deliveryEnforcementEnabled,
} from '../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  effectiveDeliveryEnforcement,
  logisticsToolEntries,
} from '../../src/farmbench/tools/registry/logistics.ts';
import { sellSpotToolEntries } from '../../src/farmbench/tools/registry/markets-tool-sell-spot.ts';

// @lat: [[unit#Unit test suite#sales-tails-delivery]]
const catalog = await loadCatalogBundle();

function sellSpot(state: FarmState, args: unknown) {
  const entry = sellSpotToolEntries.find(
    (item) => item.tool.name === 'sell_spot',
  );
  if (entry === undefined) throw new Error('sell_spot is missing');
  return entry.tool.invoke(state, args, {
    catalog,
    seed: 'sales-tails-delivery',
  });
}

function stagedState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    elevator: { tickets: 0 },
    market: {
      ...(base.market ?? {}),
      pricesCents: { ...(base.market?.pricesCents ?? {}), corn: 500 },
    },
    inventory: [
      ...base.inventory,
      {
        id: 'L-TAILS-DELIVERY',
        productId: 'corn',
        quantity: 100,
        unit: 'bu' as const,
        valueCents: 50_000,
        grade: 'US No. 1',
        moisturePct: 14,
      },
    ],
  };
}

function standardBinState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, phase: 'evening' },
    market: {
      ...(base.market ?? {}),
      pricesCents: { ...(base.market?.pricesCents ?? {}), corn: 500 },
    },
    inventory: [
      ...base.inventory,
      {
        id: 'L-STANDARD-BIN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu' as const,
        valueCents: 50_000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'grain_bin_hopper',
      },
    ],
  };
}

describe('sales tails: delivery enforcement', () => {
  test('a caller cannot opt out of the engine delivery mandate', () => {
    const state = stagedState();
    expect(deliveryEnforcementEnabled(state, false)).toBe(true);
    expect(effectiveDeliveryEnforcement(state, false)).toBe(true);
    expect(effectiveDeliveryEnforcement(state, true)).toBe(true);
    const { elevator: _elevator, ...withoutElevator } = state;
    const legacy = { ...withoutElevator, configId: 'legacy-direct' };
    expect(deliveryEnforcementEnabled(legacy)).toBe(false);
    expect(effectiveDeliveryEnforcement(legacy, true)).toBe(true);
  });

  test('an undelivered lot cannot be sold even with enforceDelivery:false', () => {
    const state = stagedState();
    const before = state.finance.cashCents;
    const blocked = sellSpot(state, {
      lotId: 'L-TAILS-DELIVERY',
      crop: 'corn',
      quantity: 10,
      enforceDelivery: false,
    });
    expect(blocked.code).toBe('DELIVERY_REQUIRED');
    expect(blocked.data).toMatchObject({ enablingTool: 'haul_load' });
    expect(blocked.state.finance.cashCents).toBe(before);
    expect(
      blocked.state.inventory.find((lot) => lot.id === 'L-TAILS-DELIVERY')
        ?.quantity,
    ).toBe(100);
  });

  test('the same seeded lot settles once it is physically at the elevator', () => {
    const state = stagedState();
    const delivered: FarmState = {
      ...state,
      inventory: state.inventory.map((lot) =>
        lot.id === 'L-TAILS-DELIVERY'
          ? { ...lot, storageStructureId: 'elevator' }
          : lot,
      ),
    };
    const sold = sellSpot(delivered, {
      lotId: 'L-TAILS-DELIVERY',
      crop: 'corn',
      quantity: 10,
      enforceDelivery: false,
    });
    expect(sold.code).toBe('OK');
    expect(
      (sold.data as { deliveryEnforcementEnabled: boolean })
        .deliveryEnforcementEnabled,
    ).toBe(true);
    expect(sold.state.finance.cashCents).toBeGreaterThan(
      delivered.finance.cashCents,
    );
  });

  test('a lotless elevator settlement stays preview-only', () => {
    const state = stagedState();
    const tool = logisticsToolEntries.find(
      (entry) => entry.tool.name === 'settle_elevator',
    );
    if (tool === undefined) throw new Error('missing settle_elevator');
    const result = tool.tool.invoke(
      state,
      { quantityBu: 10, priceCentsPerBu: 500 },
      { catalog },
    );
    expect(result.code).toBe('PREVIEW_ONLY');
    expect((result.data as { previewOnly: boolean }).previewOnly).toBe(true);
    expect(result.state).toBe(state);
  });

  test('a missed delivery night posts its penalty to cash once', () => {
    const state = stagedState();
    const miss: FarmState = {
      ...state,
      clock: { ...state.clock, day: 3, phase: 'night' },
      scheduled: [
        {
          id: 'DELIVERY-TAILS-1',
          dueDay: 1,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const after = applyDeliveryWindowMisses(miss, miss.clock);
    expect(after.scheduled).toHaveLength(0);
    expect(after.finance.cashCents).toBe(miss.finance.cashCents - 800);
    expect(
      after.notices.some(
        (notice) =>
          notice.code === 'DELIVERY_WINDOW_MISSED' &&
          notice.message.includes('800c posted to cash'),
      ),
    ).toBe(true);
    const again = applyDeliveryWindowMisses(after, after.clock);
    expect(again.finance.cashCents).toBe(after.finance.cashCents);
    const onTime: FarmState = {
      ...miss,
      clock: { ...miss.clock, day: 1 },
    };
    const kept = applyDeliveryWindowMisses(onTime, onTime.clock);
    expect(kept.finance.cashCents).toBe(onTime.finance.cashCents);
  });

  test('standard opening: sell_spot cannot bypass the delivery gate', () => {
    const state = standardBinState();
    expect(state.elevator).toBeUndefined();
    const before = state.finance.cashCents;
    const blocked = sellSpot(state, {
      lotId: 'L-STANDARD-BIN',
      crop: 'corn',
      quantity: 10,
    });
    expect(blocked.code).toBe('DELIVERY_REQUIRED');
    expect(blocked.data).toMatchObject({ enablingTool: 'haul_load' });
    expect(blocked.state.finance.cashCents).toBe(before);
    const counterparties = blocked.state.reputation?.counterparties ?? {};
    expect(counterparties['grain_bin_hopper']).toBeUndefined();
    expect(Object.keys(counterparties).length).toBe(
      Object.keys(state.reputation?.counterparties ?? {}).length,
    );
  });

  test('standard opening: a delivered lot settles against buyer standing, not a bin id', () => {
    const state = standardBinState();
    const delivered: FarmState = {
      ...state,
      inventory: state.inventory.map((lot) =>
        lot.id === 'L-STANDARD-BIN'
          ? { ...lot, storageStructureId: 'elevator' }
          : lot,
      ),
    };
    const sold = sellSpot(delivered, {
      lotId: 'L-STANDARD-BIN',
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    const buyer = sold.data['buyer'] as string;
    const counterparties = sold.state.reputation?.counterparties ?? {};
    expect(counterparties['grain_bin_hopper']).toBeUndefined();
    expect(counterparties[buyer]).toBeDefined();
  });

  test('a same-day evening spot sale settles with no false delivery miss', () => {
    const state = stagedState();
    const delivered: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'evening' },
      inventory: state.inventory.map((lot) =>
        lot.id === 'L-TAILS-DELIVERY'
          ? { ...lot, storageStructureId: 'elevator' }
          : lot,
      ),
    };
    const sold = sellSpot(delivered, {
      lotId: 'L-TAILS-DELIVERY',
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).not.toHaveProperty('deliveryWindowMissed');
  });
});
