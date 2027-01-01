/** Seeded co-op delivery and direct-standing counterfactuals. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  COOP_DELIVERY_BUYER_ID,
  COOP_EQUITY_HAIRCUT_PCT,
  coopEquityFromState,
  coopEquityValueCents,
} from '../../src/farmbench/engine/coop.ts';
import {
  directDeliveryOutcome,
  directSaleDeliveryOutcome,
  directStandingDelta,
} from '../../src/farmbench/engine/direct-channels.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { communityToolEntries } from '../../src/farmbench/tools/registry/community.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#sales-tails-coop]]
const catalog = await loadCatalogBundle();

function coopState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    market: {
      ...(base.market ?? {}),
      pricesCents: { ...(base.market?.pricesCents ?? {}), corn: 500 },
    },
    extendedSystems: {
      ...base.extendedSystems,
      coop: { equityCents: 100_000, membershipShares: 1 },
    },
    inventory: [
      ...base.inventory,
      {
        id: 'L-TAILS-COOP',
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

function deliver(state: FarmState, args: unknown) {
  const entry = communityToolEntries.find(
    (item) => item.tool.name === 'deliver_to_coop',
  );
  if (entry === undefined) throw new Error('deliver_to_coop is missing');
  return entry.tool.invoke(state, args, { catalog });
}

describe('sales tails: co-op and direct standing', () => {
  test('direct standing comes from real delivery outcomes', () => {
    const state = coopState();
    // A settled direct sale books its own same-day delivery and earns the
    // on-time credit; a raw outcome with no booking is not on time.
    const onTime = directSaleDeliveryOutcome(state, 'direct_csa', 100);
    expect(onTime.deliveredOnTime).toBe(true);
    expect(directStandingDelta(onTime.fulfilled, onTime.deliveredOnTime)).toBe(
      2,
    );
    expect(
      directDeliveryOutcome(state, 'direct_csa', 100).deliveredOnTime,
    ).toBe(false);

    // A stale legacy funds balance is not authority: no live path writes it.
    const staleFunds: FarmState = {
      ...state,
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: { 'delivery_miss:direct_csa': 100 },
      },
    };
    expect(
      directDeliveryOutcome(staleFunds, 'direct_csa', 100).deliveredOnTime,
    ).toBe(false);
    void validateToolArgs;

    const pastDue: FarmState = {
      ...state,
      clock: { ...state.clock, day: 5 },
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-PAST-DUE',
          kind: 'delivery',
          dueDay: 3,
          dueYearIndex: state.clock.yearIndex,
          amountCents: null,
          productId: 'direct_csa',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const late = directDeliveryOutcome(pastDue, 'direct_csa', 100);
    expect(late.deliveredOnTime).toBe(false);
    expect(late.daysLate).toBeGreaterThan(0);
    expect(directStandingDelta(late.fulfilled, late.deliveredOnTime)).toBe(-2);

    const empty = directDeliveryOutcome(state, 'direct_csa', 0);
    expect(directStandingDelta(empty.fulfilled, empty.deliveredOnTime)).toBe(
      -8,
    );
  });

  test('co-op delivery credits patronage and raises delivery standing', () => {
    const state = coopState();
    // A delivery settles against a same-day slot booked for the load.
    const booked: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DEL-COOP-CREDIT',
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          rankedBuyerId: COOP_DELIVERY_BUYER_ID,
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const result = deliver(booked, { lotId: 'L-TAILS-COOP', bushels: 100 });
    expect(result.code).toBe('OK');
    const data = result.data as {
      standing: number;
      standingDelta: number;
      patronagePendingCents: { cashCents: number; equityCents: number };
      patronageSettlement: string;
      revenueCents: number;
      coopEquity: { equityCents: number; valueCents: number };
    };
    // The reported standing is the one blended buyer-standing authority
    // (reputation 50 and delivery standing 72), not a third co-op number.
    expect(data.standing).toBe(61);
    expect(data.standingDelta).toBe(2);
    expect(
      data.patronagePendingCents.cashCents +
        data.patronagePendingCents.equityCents,
    ).toBe(500);
    // Delivery records bushels; the annual settlement is the payer.
    expect(data.patronageSettlement).toBe('year_end');
    expect(result.state.extendedSystems?.coop?.equityCents).toBe(100_000);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents + data.revenueCents,
    );
    expect(data.coopEquity.valueCents).toBe(
      Math.round(data.coopEquity.equityCents * (1 - COOP_EQUITY_HAIRCUT_PCT)),
    );
  });

  test('co-op equity readouts apply the published haircut exactly once', () => {
    const state = coopState();
    const raw = state.extendedSystems?.coop?.equityCents ?? 0;
    const once = coopEquityValueCents(raw);
    const twice = coopEquityValueCents(once);
    expect(once).not.toBe(twice);
    for (const name of ['get_coop_equity', 'get_coop_status']) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing ${name}`);
      const result = tool.invoke(state, {}, { catalog });
      const data = result.data as {
        equityCents: number;
        valueCents?: number;
        equityValueCents?: number;
        haircutPct: number;
      };
      expect(data.equityCents).toBe(raw);
      expect(data.valueCents ?? data.equityValueCents).toBe(once);
      expect(data.haircutPct).toBe(COOP_EQUITY_HAIRCUT_PCT);
    }
    expect(computeNav(state).coopEquity).toBe(once);
  });

  test('a booked co-op delivery counts once and a partial load keeps the remainder', () => {
    const state = coopState();
    const booked: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DEL-COOP-1',
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          rankedBuyerId: COOP_DELIVERY_BUYER_ID,
          productId: 'corn',
          quantity: 80,
          unit: 'bu',
        },
      ],
    };
    // The 80 bu booking is the delivery's own slot, not other demand.
    const partial = deliver(booked, { lotId: 'L-TAILS-COOP', bushels: 50 });
    expect(partial.code).toBe('OK');
    const remainder = partial.state.scheduled.find(
      (item) => item.id === 'DEL-COOP-1',
    );
    expect(remainder?.quantity).toBe(30);
    const rest = deliver(partial.state, {
      lotId: 'L-TAILS-COOP',
      bushels: 30,
    });
    expect(rest.code).toBe('OK');
    expect(rest.state.scheduled.some((item) => item.id === 'DEL-COOP-1')).toBe(
      false,
    );
  });

  test('co-op delivery rejects oversized lots and missing membership', () => {
    const state = coopState();
    const oversized = deliver(state, {
      lotId: 'L-TAILS-COOP',
      bushels: 101,
    });
    expect(oversized.code).toBe('INSUFFICIENT_INVENTORY');
    expect(oversized.state).toBe(state);
    const { coop: _coop, ...withoutCoop } = state.extendedSystems ?? {};
    const notMember = deliver(
      { ...state, extendedSystems: withoutCoop },
      { lotId: 'L-TAILS-COOP', bushels: 10 },
    );
    expect(notMember.code).toBe('PRECONDITION_FAILED');
    expect((notMember.data as { enablingTool: string }).enablingTool).toBe(
      'join_coop',
    );
    expect(coopEquityFromState(notMember.state).valueCents).toBe(0);
  });
});
