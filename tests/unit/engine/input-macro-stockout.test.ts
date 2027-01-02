/** Input-price macro coupling, order-level stock-outs, strike/shock suppliers, revised-ETA delivery. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  commodityReferenceMovePct,
  deliverDueInputOrders,
  inputOrdersInTransitCents,
  macroAdjustedUnitPriceCents,
  SUPPLIER_PRICE_SHOCK_PCT,
  supplierOrderFill,
} from '../../../src/farmbench/engine/input-market.ts';
import { reputationServiceFeeMultiplier } from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Trusted supplier: the availability gate fills every ordered unit. */
function trustedSupplier(state: FarmState): FarmState {
  return {
    ...state,
    reputation: {
      ...(state.reputation ?? { counterparties: {} }),
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        'input_supplier:coop_standard': {
          score: 100,
          defaults: 0,
          violations: 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'trusted supplier fixture',
        },

      },
    },
  };
}

/** Evening-phase session for M/A/E tools. */
function eveningSession(run: Awaited<ReturnType<typeof createRun>>) {
  return createSession({
    ...run,
    state: trustedSupplier({
      ...run.state,
      clock: {
        ...run.state.clock,
        phase: 'evening',
        ticks: run.state.clock.ticks + 2,
      },
    }),
  });
}

/** Morning-phase state on a given day. */
function morningState(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day, phase: 'morning' } };
}

// @lat: [[unit-engine#Engine unit tests#macro-index coupling]]
describe('macro-index coupling', () => {
  test('fertilizer quote co-moves with the corn rally', () => {
    expect(macroAdjustedUnitPriceCents(55, 'fertilizer', 20)).toBe(
      Math.round(55 * (1 + (0.35 * 20) / 100)),
    );
    expect(macroAdjustedUnitPriceCents(55, 'fertilizer', 20)).toBe(59);
  });

  test('null and unknown indices pass through', () => {
    expect(macroAdjustedUnitPriceCents(55, null, 20)).toBe(55);
    expect(macroAdjustedUnitPriceCents(55, 'unlisted', 20)).toBe(55);
  });

  test('negative moves cut the quote but never below one cent', () => {
    expect(macroAdjustedUnitPriceCents(55, 'feed', -10)).toBe(
      Math.round(55 * (1 - (0.45 * 10) / 100)),
    );
    expect(macroAdjustedUnitPriceCents(1, 'feed', -100)).toBe(1);
  });

  test('commodity move is the corn deviation in percent', () => {
    expect(commodityReferenceMovePct(550, 500)).toBe(10);
    expect(commodityReferenceMovePct(0, 500)).toBe(0);
    expect(commodityReferenceMovePct(500, 0)).toBe(0);
  });

  test('commodity reference uses the catalog corn profile base', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state.market?.priceProfiles?.['corn']?.basePriceCents;
    const session = createSession(run);
    const quote = await invokeTool(session, 'get_input_market', {});
    expect(quote.code).toBe('OK');
    const data = quote.data as {
      readonly commodityReference?: {
        readonly crop: string;
        readonly priceCents: number;
        readonly basePriceCents: number;
        readonly movePct: number;
      };
    };
    expect(data.commodityReference?.crop).toBe('corn');
    expect(data.commodityReference?.basePriceCents).toBe(base);
    expect(data.commodityReference?.priceCents).toBe(
      run.state.market?.pricesCents['corn'],
    );
    expect(data.commodityReference?.movePct).toBe(
      Math.round(
        commodityReferenceMovePct(
          run.state.market?.pricesCents['corn'] ?? 0,
          base ?? 0,
        ) * 100,
      ) / 100,
    );
  });

  test('indexed order prices rise with the market; unindexed do not', async () => {
    const base = eveningSession(await createRun({ seed: '1' }));
    const rallied = createSession({
      ...base.run,
      state: {
        ...base.run.state,
        finance: { ...base.run.state.finance, cashCents: 10_000_000 },
        market: {
          ...(base.run.state.market ?? { pricesCents: {} }),
          pricesCents: {
            ...(base.run.state.market?.pricesCents ?? {}),
            corn: 600,
          },
        },
      },
    });
    const basePrice =
      base.run.state.market?.priceProfiles?.['corn']?.basePriceCents ?? 500;
    const expectedMove = ((600 - basePrice) / basePrice) * 100;
    const ordered = await invokeTool(rallied, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    const data = ordered.data as Record<string, unknown>;
    // Fertilizer beta 0.35 scales the corn deviation into the 55c quote.
    expect(data['commodityMovePct']).toBe(Math.round(expectedMove * 100) / 100);
    expect(data['priceIndexId']).toBe('fertilizer');
    expect(data['betaCommodity']).toBe(0.35);
    expect(data['betaEnergy']).toBe(0);
    expect(data['energyMovePct']).toBe(0);
    // The trusted supplier's published standing fee applies on top of the
    // macro-indexed quote; neutral standing leaves this multiplier at 1.
    expect(data['unitPriceCents']).toBe(
      Math.round(
        Math.round(55 * (1 + (0.35 * expectedMove) / 100)) *
          reputationServiceFeeMultiplier(100),
      ),
    );
    expect(data['priceShockApplied']).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#order-level stock-outs beyond caps]]
describe('order-level stock-outs beyond caps', () => {
  test('supplierOrderFill reports OK, partial and out', () => {
    expect(supplierOrderFill({ quantity: 100 })).toEqual({
      fillable: 100,
      code: 'OK',
    });
    expect(supplierOrderFill({ quantity: 100, stockUnits: 40 })).toEqual({
      fillable: 40,
      code: 'PARTIAL_FILL',
    });
    expect(supplierOrderFill({ quantity: 100, stockUnits: 0 })).toEqual({
      fillable: 0,
      code: 'STOCK_OUT',
    });
    expect(
      supplierOrderFill({ quantity: 100, stockUnits: 40, availabilityPct: 50 }),
    ).toEqual({
      fillable: 20,
      code: 'PARTIAL_FILL',
    });
  });

  test('explicit supplier stock caps the order', async () => {
    const base = eveningSession(await createRun({ seed: 'input-stock' }));
    const withStock = (stock: number) =>
      createSession({
        ...base.run,
        state: {
          ...base.run.state,
          finance: { ...base.run.state.finance, cashCents: 10_000_000 },
          extendedSystems: {
            ...base.run.state.extendedSystems,
            inputMarket: {
              reputation:
                base.run.state.extendedSystems?.inputMarket?.reputation ?? 0,
              ...(base.run.state.extendedSystems?.inputMarket ?? {}),
              stock,
            },
          },
        },
      });
    const funded = withStock(40);
    const partial = await invokeTool(funded, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
      supplierStockUnits: 40,
    });
    expect(partial.code).toBe('PARTIAL_FILL');
    expect((partial.data as Record<string, unknown>)['fulfilledQuantity']).toBe(
      40,
    );
    const out = await invokeTool(withStock(0), 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
      supplierStockUnits: 0,
    });
    expect(out.code).toBe('STOCK_OUT');
  });
});

// @lat: [[unit-engine#Engine unit tests#strike and price-shock suppliers]]
describe('strike and price-shock suppliers', () => {
  test('exposed supplier strikes on the seeded draw', async () => {
    let struck: Awaited<ReturnType<typeof invokeTool>> | null = null;
    let clean: Awaited<ReturnType<typeof invokeTool>> | null = null;
    for (let i = 0; i < 60; i += 1) {
      const session = eveningSession(
        await createRun({ seed: `input-strike-${i}` }),
      );
      const funded = createSession({
        ...session.run,
        state: {
          ...session.run.state,
          finance: { ...session.run.state.finance, cashCents: 10_000_000 },
        },
      });
      const ordered = await invokeTool(funded, 'order_input', {
        product: 'cattle-grain',
        quantity: 100,
        supplier: 'feed_mill',
      });
      if (ordered.code === 'STOCK_OUT' && struck === null) struck = ordered;
      if (ordered.code === 'OK' && clean === null) clean = ordered;
      if (struck !== null && clean !== null) break;
    }
    expect(struck).not.toBeNull();
    if (struck === null) throw new Error('no strike seed found in range');
    expect((struck.data as Record<string, unknown>)['strike']).toBe(true);
    expect(clean).not.toBeNull();
  });

  test('flagged supplier re-quotes upward on the seeded shock draw', async () => {
    let shocked: Awaited<ReturnType<typeof invokeTool>> | null = null;
    let listed: Awaited<ReturnType<typeof invokeTool>> | null = null;
    for (let i = 0; i < 60; i += 1) {
      const session = eveningSession(
        await createRun({ seed: `input-shock-${i}` }),
      );
      const funded = createSession({
        ...session.run,
        state: {
          ...session.run.state,
          finance: { ...session.run.state.finance, cashCents: 10_000_000 },
        },
      });
      const ordered = await invokeTool(funded, 'order_input', {
        product: 'diesel',
        quantity: 100,
        supplier: 'fuel_terminal',
      });
      if (ordered.code !== 'OK') continue;
      const data = ordered.data as Record<string, unknown>;
      if (data['priceShockApplied'] === true && shocked === null)
        shocked = ordered;
      if (data['priceShockApplied'] === false && listed === null)
        listed = ordered;
      if (shocked !== null && listed !== null) break;
    }
    expect(shocked).not.toBeNull();
    expect(listed).not.toBeNull();
    if (shocked === null || listed === null) {
      throw new Error('no shock contrast seeds found in range');
    }
    const shockedUnit = (shocked.data as Record<string, unknown>)[
      'unitPriceCents'
    ] as number;
    const listedUnit = (listed.data as Record<string, unknown>)[
      'unitPriceCents'
    ] as number;
    expect(shockedUnit).toBe(
      Math.round((listedUnit * (100 + SUPPLIER_PRICE_SHOCK_PCT)) / 100),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#revised-ETA delivery path]]
describe('revised-ETA delivery path', () => {
  test('missed Morning ticks catch up with a late notice', async () => {
    const base = eveningSession(await createRun({ seed: 'input-catchup' }));
    const funded = createSession({
      ...base.run,
      state: {
        ...base.run.state,
        finance: { ...base.run.state.finance, cashCents: 10_000_000 },
      },
    });
    const ordered = await invokeTool(funded, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    expect(inputOrdersInTransitCents(funded.run.state)).toBeGreaterThan(0);
    // Order placed in the evening for next-morning delivery; skip two
    // mornings so the catch-up path delivers it late with a notice.
    const booking = ordered.data as { id: string; inventoryLotId: string };
    const dueDay = (ordered.data as { dueDay: number }).dueDay;
    const lateDay = (dueDay % 365) + 1;
    const late = deliverDueInputOrders(morningState(funded.run.state, lateDay));
    expect(
      late.inventory.some((lot) => lot.id === booking.inventoryLotId),
    ).toBe(true);
    expect(
      late.notices.some((notice) => notice.code === 'INPUT_DELIVERY_LATE'),
    ).toBe(true);
    expect(inputOrdersInTransitCents(late)).toBe(0);
  });

  test('on-time delivery files no late notice', async () => {
    const base = eveningSession(await createRun({ seed: 'input-ontime' }));
    const funded = createSession({
      ...base.run,
      state: {
        ...base.run.state,
        finance: { ...base.run.state.finance, cashCents: 10_000_000 },
      },
    });
    const ordered = await invokeTool(funded, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    const booking = ordered.data as {
      id: string;
      inventoryLotId: string;
      dueDay: number;
    };
    expect(inputOrdersInTransitCents(funded.run.state)).toBeGreaterThan(0);
    const delivered = deliverDueInputOrders(
      morningState(funded.run.state, booking.dueDay),
    );
    expect(
      delivered.inventory.some((lot) => lot.id === booking.inventoryLotId),
    ).toBe(true);
    expect(
      delivered.notices.some((notice) => notice.code === 'INPUT_DELIVERY_LATE'),
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SUPPLIER_PRICE_SHOCK_PCT).not.toBeAny();
expectTypeOf(commodityReferenceMovePct).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(deliverDueInputOrders).not.toBeAny();
expectTypeOf(inputOrdersInTransitCents).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(macroAdjustedUnitPriceCents).not.toBeAny();
expectTypeOf(supplierOrderFill).not.toBeAny();
