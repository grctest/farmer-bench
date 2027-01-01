/** Acceptance regressions for the cooperative-representative fixes (OB-CR-01..OB-CR-13). */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import {
  COOP_CALL_DEFERRALS_KEY_PREFIX,
  COOP_CALL_DEFERRAL_CAP,
  COOP_CAPITAL_CALL_ISSUE_DAY,
  COOP_DELIVERY_BUYER_ID,
  COOP_NEIGHBOUR_ID,
  COOP_PATRONAGE_CENTS_PER_BU,
  COOP_REJOIN_COOLDOWN_DAYS,
  coopDaysSinceDeparture,
  coopEquityValueCents,
  retainedMarginCents,
} from '../../../src/farmbench/engine/coop.ts';
import {
  coopCallDebtKey,
  coopCapitalCallTerms,
  coopPatronageCents,
  scheduleEngineCoopCapitalCall,
  scheduleEngineCoopFailure,
  settleDueCoopCapitalCalls,
  writeDownCoopFailure,
} from '../../../src/farmbench/engine/coop-system.ts';
import { patronageNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import {
  applyDeliveryWindowMisses,
  deliveryMissKey,
} from '../../../src/farmbench/engine/market-system.ts';
import { counterpartyKind } from '../../../src/farmbench/engine/negotiation.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  COUNTERPARTY,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { ORG_OWNER_ID } from '../../../src/farmbench/engine/delegation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TOOL_ARG_KEYS_BY_NAME } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  haulDistanceKm,
  rankHaulDestinations,
} from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-cooperative-representative]]
const catalog = await loadCatalogBundle();
const SEED = 'workers-cooperative-representative';
const LOT_ID = 'L-COOP-REP';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function memberState(shares = 1): FarmState {
  const base = buildStartingState(catalog);
  const priced: FarmState = {
    ...base,
    market: {
      ...(base.market ?? {}),
      pricesCents: { ...(base.market?.pricesCents ?? {}), corn: 500 },
    },
  };
  const joined = invoke('join_coop', priced, { shares });
  if (joined.code !== 'OK') throw new Error(`join_coop failed: ${joined.code}`);
  return joined.state;
}

function withLot(
  state: FarmState,
  overrides: Partial<{
    moisturePct: number;
    grade: string;
    quantity: number;
  }> = {},
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: LOT_ID,
        productId: 'corn',
        quantity: overrides.quantity ?? 1000,
        unit: 'bu' as const,
        valueCents: (overrides.quantity ?? 1000) * 500,
        grade: overrides.grade ?? 'US No. 1',
        moisturePct: overrides.moisturePct ?? 14,
      },
    ],
  };
}

function deliver(state: FarmState, bushels = 1000): ToolInvocationResult {
  return invoke('deliver_to_coop', withCoopBooking(state, bushels), {
    lotId: LOT_ID,
    bushels,
  });
}

/** A co-op delivery settles against a same-day slot booked for the load. */
function withCoopBooking(state: FarmState, bushels = 1000): FarmState {
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      {
        id: 'DELIVERY-COOP-TEST',
        kind: 'delivery' as const,
        dueDay: state.clock.day,
        dueYearIndex: state.clock.yearIndex,
        amountCents: null,
        productId: 'elevator',
        rankedBuyerId: COOP_DELIVERY_BUYER_ID,
        quantity: bushels,
        unit: 'bu',
      },
    ],
  };
}

function trustedState(state: FarmState): FarmState {
  const withReputation = adjustReputation(
    state,
    COUNTERPARTY.coopContract,
    50,
    'trusted co-op member',
    state.clock,
  );
  return {
    ...withReputation,
    extendedSystems: {
      ...withReputation.extendedSystems,
      marketSalePaths: {
        contracts: 0,
        ...(withReputation.extendedSystems?.marketSalePaths ?? {}),
        counterpartyStanding: { [COOP_DELIVERY_BUYER_ID]: 100 },
      },
    },
  };
}

function suspendedState(state: FarmState): FarmState {
  const low = adjustReputation(
    state,
    COUNTERPARTY.coopContract,
    -50,
    'blacklisted co-op member',
    state.clock,
  );
  return {
    ...low,
    extendedSystems: {
      ...low.extendedSystems,
      marketSalePaths: {
        contracts: 0,
        ...(low.extendedSystems?.marketSalePaths ?? {}),
        counterpartyStanding: { [COOP_DELIVERY_BUYER_ID]: 0 },
      },
    },
  };
}

describe('cooperative representative: patronage and quality gates', () => {
  test('OB-CR-01 positive: 1000 bu earn exactly one 5000c patronage split', async () => {
    const before = memberState();
    const equityBefore = before.extendedSystems?.coop?.equityCents ?? 0;
    const cashBefore = before.finance.cashCents;
    const result = deliver(withLot(before));
    expect(result.code).toBe('OK');
    const data = dataOf(result) as {
      patronagePendingCents: {
        cashCents: number;
        equityCents: number;
        totalCents: number;
      };
      revenueCents: number;
    };
    expect(data.patronagePendingCents).toEqual({
      cashCents: 2500,
      equityCents: 2500,
      totalCents: 5000,
    });
    // Delivery records the bushels; the annual settlement is the payer.
    expect(result.state.extendedSystems?.coop?.equityCents).toBe(equityBefore);
    expect(result.state.finance.cashCents).toBe(cashBefore + data.revenueCents);
    const night = patronageNight(result.state, {
      clock: { ...result.state.clock, day: 365, phase: 'night' as const },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(night.extendedSystems?.coop?.equityCents).toBe(equityBefore + 2500);
    expect(night.finance.cashCents).toBe(result.state.finance.cashCents + 2500);
    assertStateInvariants(night);
  });

  test('OB-CR-01 negative: repeated Night sweep and corrupt equity are rejected', async () => {
    const first = deliver(withLot(memberState()));
    const night = patronageNight(first.state, {
      clock: { ...first.state.clock, day: 365, phase: 'night' as const },
      seed: SEED,
      inspectionProbability: 0,
    });
    const second = patronageNight(night, {
      clock: { ...night.clock, day: 365, phase: 'night' as const },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(second.extendedSystems?.coop?.equityCents).toBe(
      night.extendedSystems?.coop?.equityCents,
    );
    const coop = night.extendedSystems?.coop;
    if (coop === undefined) throw new Error('missing coop seam');
    expect(() =>
      assertStateInvariants({
        ...night,
        extendedSystems: {
          ...night.extendedSystems,
          coop: { ...coop, equityCents: coop.equityCents + 1 },
        },
      }),
    ).toThrow(/coop equity/);
  });

  test('OB-CR-02 positive: wet and low-grade lots settle through a dockage ticket', async () => {
    const wet = deliver(withLot(memberState(), { moisturePct: 18 }));
    expect(wet.code).toBe('OK');
    const wetData = dataOf(wet) as {
      revenueCents: number;
      conformingBushels: number;
      settlementTicket: {
        netCents: number;
        lines: readonly { label: string }[];
      };
      patronagePendingCents: { totalCents: number };
    };
    expect(wetData.conformingBushels).toBeLessThan(1000);
    expect(wetData.settlementTicket.lines.map((line) => line.label)).toEqual(
      expect.arrayContaining(['moisture_shrink', 'drying_charge']),
    );
    expect(wetData.revenueCents).toBe(wetData.settlementTicket.netCents);
    expect(wetData.patronagePendingCents.totalCents).toBeLessThan(5000);
    const lowGrade = deliver(withLot(memberState(), { grade: 'feed' }));
    const lowData = dataOf(lowGrade) as {
      gradeAdjustedPriceCentsPerBu: number;
    };
    expect(lowData.gradeAdjustedPriceCentsPerBu).toBeLessThan(500);
  });

  test('OB-CR-02 negative: severe moisture is refused before any state moves', async () => {
    const state = withCoopBooking(
      withLot(memberState(), { moisturePct: 25 }),
    );
    const result = invoke('deliver_to_coop', state, {
      lotId: LOT_ID,
      bushels: 1000,
    });
    expect(result.code).toBe('ELEVATOR_REJECTED');
    expect((dataOf(result) as { enablingTool: string }).enablingTool).toBe(
      'manage_storage',
    );
    expect(result.state).toBe(state);
  });

  test('OB-CR-02 negative: a pledged lot cannot leave through the co-op door', () => {
    const state = withLot(memberState());
    const pledged: FarmState = {
      ...state,
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          `collateral_pledge:${LOT_ID}`,
        ],
        funds: state.programsState?.funds ?? {},
      },
    };
    void validateToolArgs;
    const booked = withCoopBooking(pledged);
    const result = invoke('deliver_to_coop', booked, {
      lotId: LOT_ID,
      bushels: 1000,
    });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.state).toBe(booked);
  });

  test('OB-CR-02 negative: a full co-op slot refuses before inventory moves', () => {
    const state = withLot(memberState());
    const booking = {
      id: 'DELIVERY-COOP-FULL',
      dueDay: state.clock.day,
      dueYearIndex: state.clock.yearIndex,
      kind: 'delivery' as const,
      amountCents: null,
      productId: COOP_DELIVERY_BUYER_ID,
      quantity: 10_000_000,
      unit: 'bu',
    };
    const booked: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        booking,
        { ...booking, id: 'DELIVERY-COOP-FULL-2' },
      ] as typeof state.scheduled,
    };
    const result = invoke('deliver_to_coop', booked, {
      lotId: LOT_ID,
      bushels: 1000,
    });
    expect(result.code).toBe('SLOT_FULL');
    expect(result.state).toBe(booked);
  });
  test('OB-CR-11: a capped call defaults only on its shifted due date', () => {
    const state = withLot(memberState());
    const callId = 'CALL-CH11';
    const withCall: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
      scheduled: [
        ...state.scheduled,
        {
          id: callId,
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: 'coop_capital_call' as const,
          amountCents: 100_000,
          productId: 'equity',
          quantity: 1,
          unit: 'share',
        },
      ],
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`${COOP_CALL_DEFERRALS_KEY_PREFIX}${callId}`]:
            COOP_CALL_DEFERRAL_CAP,
        },
      },
    };
    const clock = withCall.clock;
    // Off the due date nothing happens: the cap is a count of chances, never
    // an early default.
    const early = settleDueCoopCapitalCalls(withCall, {
      ...clock,
      day: clock.day + 1,
    });
    expect(early.scheduled.some((item) => item.id === callId)).toBe(true);
    expect(early.notices.some((n) => n.code === 'COOP_CALL_DEFAULT')).toBe(
      false,
    );
    // On the published due date the capped call defaults rather than shifting
    // a fourth time, so the advertised consequence is finally reachable.
    const defaulted = settleDueCoopCapitalCalls(withCall, clock);
    expect(defaulted.scheduled.some((item) => item.id === callId)).toBe(false);
    expect(defaulted.notices.some((n) => n.code === 'COOP_CALL_DEFAULT')).toBe(
      true,
    );
  });

  test('OB-CR-09: unpaid co-op checks are derived from open receivables', () => {
    const state = memberState();
    const market = state.market;
    if (market === undefined) throw new Error('missing market');
    const receivable = {
      id: 'FWD-COOP-EXPOSURE',
      type: 'deferred_pay' as const,
      cropId: 'corn',
      buyer: COOP_DELIVERY_BUYER_ID,
      quantity: 100,
      unit: 'bu',
      priceCentsPerUnit: 500,
      deliveryYearIndex: 0,
      deliveryDay: 1,
      paymentYearIndex: 0,
      paymentDay: 30,
      status: 'pending_payment' as const,
      deliveredQuantity: 100,
      shortfallQuantity: 0,
      settlementCents: 0,
      receivableCents: 50_000,
    };
    const withExposure: FarmState = {
      ...state,
      market: { ...market, contracts: [...(market.contracts ?? []), receivable] },
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          `coop_failure:${state.clock.yearIndex}`,
        ],
        funds: state.programsState?.funds ?? {},
      },
    };
    const exposed = writeDownCoopFailure(withExposure, withExposure.clock);
    expect(
      exposed.notices.find((notice) => notice.code === 'COOP_FAILURE')?.message,
    ).toContain('unpaid checks 50000c');
    const noReceivable: FarmState = {
      ...withExposure,
      market: { ...market, contracts: market.contracts ?? [] },
    };
    const clean = writeDownCoopFailure(noReceivable, noReceivable.clock);
    expect(
      clean.notices.find((notice) => notice.code === 'COOP_FAILURE')?.message,
    ).toContain('unpaid checks 0c');
  });

  test('OB-CR-13: a second join is refused and a rejoin keeps history', () => {
    const member = memberState();
    const again = invoke('join_coop', member, { shares: 1 });
    expect(again.code).toBe('ALREADY_MEMBER');
    expect(again.state).toBe(member);

    const base = buildStartingState(catalog);
    const departed: FarmState = {
      ...base,
      clock: { ...base.clock, day: 100 },
      extendedSystems: {
        ...base.extendedSystems,
        coop: {
          equityCents: 50_000,
          membershipShares: 0,
          deliveredBushels: 900,
          patronizedBushels: 600,
          cashPatronageCents: 1_500,
          capitalCallCents: 10_000,
          lastPatronageYearIndex: 0,
          leftYearIndex: 0,
          leftDay: 1,
          failedYearIndex: 0,
        },
      },
    };
    const rejoined = invoke('join_coop', departed, { shares: 1 });
    expect(rejoined.code).toBe('OK');
    const coop = rejoined.state.extendedSystems?.coop;
    // Patronage and call history survive...
    expect(coop?.deliveredBushels).toBe(900);
    expect(coop?.patronizedBushels).toBe(600);
    expect(coop?.cashPatronageCents).toBe(1_500);
    expect(coop?.capitalCallCents).toBe(10_000);
    // ...while the departure/failure stamps are cleared.
    expect(coop?.leftYearIndex).toBeUndefined();
    expect(coop?.leftDay).toBeUndefined();
    expect(coop?.failedYearIndex).toBeUndefined();
    expect(coop?.membershipShares).toBe(1);
  });
});

describe('cooperative representative: obligation, standing and premium', () => {
  test('OB-CR-03 positive: a booked co-op delivery clears its booking without penalty', async () => {
    const state = withLot(memberState());
    const booked: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-COOP-1',
          kind: 'delivery',
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          amountCents: null,
          productId: 'elevator',
          rankedBuyerId: COOP_DELIVERY_BUYER_ID,
          quantity: 1000,
          unit: 'bu',
        },
      ],
    };
    const result = deliver(booked);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bookingCleared']).toBe('DELIVERY-COOP-1');
    expect(
      result.state.scheduled.some((item) => item.id === 'DELIVERY-COOP-1'),
    ).toBe(false);
    expect(
      result.state.notices.some((n) => n.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(false);
  });

  test('OB-CR-03 negative: a missed co-op booking docks coop_contract, not elevator', async () => {
    const state = memberState();
    const booked: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-COOP-MISS',
          kind: 'delivery',
          dueDay: 1,
          dueYearIndex: state.clock.yearIndex,
          amountCents: null,
          productId: 'elevator',
          rankedBuyerId: COOP_DELIVERY_BUYER_ID,
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const clock = { ...state.clock, day: 2, phase: 'night' as const };
    const elevatorBefore =
      booked.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'elevator'
      ];
    const missed = applyDeliveryWindowMisses(booked, clock);
    const standing =
      missed.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {};
    expect(standing[COOP_DELIVERY_BUYER_ID]).toBeLessThan(70);
    expect(standing['elevator']).toBe(elevatorBefore);
    expect(
      missed.programsState?.funds?.[deliveryMissKey(COOP_DELIVERY_BUYER_ID)],
    ).toBeUndefined();
    expect(
      missed.notices.some((n) => n.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(true);
    const replay = applyDeliveryWindowMisses(missed, clock);
    expect(replay.notices.length).toBe(missed.notices.length);
  });

  test('OB-CR-05/06 positive: a trusted member earns the published premium', async () => {
    const before = trustedState(withLot(memberState()));
    const result = deliver(before);
    expect(result.code).toBe('OK');
    const data = dataOf(result) as {
      premiumPct: number;
      premiumCents: number;
      gradeAdjustedPriceCentsPerBu: number;
      priceCentsPerBu: number;
      standingBand: string;
    };
    expect(data.premiumPct).toBe(2);
    expect(data.premiumCents).toBeGreaterThan(0);
    expect(data.priceCentsPerBu).toBeGreaterThan(
      data.gradeAdjustedPriceCentsPerBu,
    );
    // The reported premium is the uplift the settlement actually applied.
    expect(data.premiumCents).toBe(
      (data.priceCentsPerBu - data.gradeAdjustedPriceCentsPerBu) * 1000,
    );
    expect(data.standingBand).toBe('trusted');
    expect(getBuyerStanding(before, COOP_DELIVERY_BUYER_ID).band).toBe(
      'trusted',
    );
  });

  test('OB-CR-05/06 negative: suspended members are blocked and caller terms ignored', async () => {
    const state = withLot(suspendedState(memberState()));
    const result = invoke('deliver_to_coop', state, {
      lotId: LOT_ID,
      bushels: 1000,
      standing: 100,
      premium: 50,
      price: 99999,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
    expect((dataOf(result) as { enablingTool: string }).enablingTool).toBe(
      'rebuild_buyer_trust',
    );
    expect(result.state).toBe(state);
    expect(COUNTERPARTY.coopContract).toBe('coop_contract');
    expect(counterpartyKind(COOP_DELIVERY_BUYER_ID)).toBe('coop_buyer');
    expect(counterpartyKind('npc-prairie')).toBe('npc_farm');
  });

  test('OB-CR-07 positive: co-op freight uses the neighbour distance and capacity is published', async () => {
    const state = memberState();
    expect(haulDistanceKm(COOP_DELIVERY_BUYER_ID, state)).toBeCloseTo(4.2);
    const channel = catalog.markets.channels.find(
      (entry) => entry.id === COOP_DELIVERY_BUYER_ID,
    );
    expect(channel?.daily_capacity_units).toBeGreaterThan(0);
    const capacity = channel?.daily_capacity_units ?? 4000;
    const deliverDay = state.clock.day;
    const deliverYear = state.clock.yearIndex;
    const booking = {
      kind: 'delivery' as const,
      dueDay: deliverDay,
      dueYearIndex: deliverYear,
      amountCents: null,
      productId: 'elevator',
      rankedBuyerId: COOP_DELIVERY_BUYER_ID,
      unit: 'bu',
    };
    // The delivery's own same-day booking (10 bu) plus a competitor booking
    // that fills the rest of the band: the extra 10 bu overflows it.
    const full: FarmState = {
      ...withLot(state),
      scheduled: [
        ...state.scheduled,
        { ...booking, id: 'DELIVERY-OWN', quantity: 10 },
        { ...booking, id: 'DELIVERY-FULL', quantity: capacity },
      ],
    };
    const result = invoke('deliver_to_coop', full, {
      lotId: LOT_ID,
      bushels: 10,
    });
    expect(result.code).toBe('SLOT_FULL');
    expect((dataOf(result) as { capacityBu: number }).capacityBu).toBe(
      capacity,
    );
  });
});

describe('cooperative representative: calls, failure and recovery', () => {
  test('OB-CR-04 positive: engine schedules a state-derived call that settles once', async () => {
    const state = memberState();
    const terms = coopCapitalCallTerms(state, {
      ...state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
    });
    expect(terms.callPct).toBe(0.1);
    expect(terms.amountCents).toBe(10_000);
    const issued = scheduleEngineCoopCapitalCall(state, {
      ...state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
      phase: 'night' as const,
    });
    expect(
      issued.scheduled.some(
        (item) =>
          item.kind === 'coop_capital_call' && item.amountCents === 10_000,
      ),
    ).toBe(true);
    const equityBefore = issued.extendedSystems?.coop?.equityCents ?? 0;
    const settled = settleDueCoopCapitalCalls(issued, {
      ...state.clock,
      day: terms.dueDay,
      phase: 'night' as const,
    });
    expect(settled.extendedSystems?.coop?.equityCents).toBe(
      equityBefore + terms.amountCents,
    );
    expect(settled.notices.some((n) => n.code === 'COOP_CAPITAL_CALL')).toBe(
      true,
    );
    assertStateInvariants(settled);
  });

  test('OB-CR-04 negative: caller callPct and dueDay are ignored and reported', async () => {
    const base = memberState();
    // The annual issuer opens on the published issue day (day 30).
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 30 },
    };
    const scheduled = invoke('schedule_coop_capital_call', state, {
      callPct: 1,
      dueDay: 7,
      dueYearIndex: 3,
    });
    expect(scheduled.code).toBe('OK');
    const data = dataOf(scheduled) as {
      callCents: number;
      dueDay: number;
      dueYearIndex: number;
      ignoredArgs: string[];
    };
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['callPct', 'dueDay', 'dueYearIndex']),
    );
    expect(data.callCents).toBe(10_000);
    expect(data.dueDay).not.toBe(7);
    expect(data.dueYearIndex).not.toBe(3);
    const immediate = invoke('coop_capital_call', scheduled.state, {
      callPct: 1,
    });
    expect(
      (dataOf(immediate) as { ignoredArgs: string[] }).ignoredArgs,
    ).toContain('callPct');
  });

  test('OB-CR-04/08 positive: an unpaid call defaults once and is recoverable', async () => {
    let state = memberState(100);
    let clock = {
      ...state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
      phase: 'night' as const,
    };
    state = scheduleEngineCoopCapitalCall(state, clock);
    for (let i = 0; i < COOP_CALL_DEFERRAL_CAP + 1; i += 1) {
      clock = { ...clock, day: 30 + 14 + i * 7 };
      state = settleDueCoopCapitalCalls(state, clock);
    }
    expect(
      state.notices.filter((n) => n.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(1);
    expect(
      state.programsState?.funds?.[coopCallDebtKey(state.clock.yearIndex)],
    ).toBeGreaterThan(0);
    assertStateInvariants(state);
    const coopStandingBefore = getBuyerStanding(
      state,
      COOP_DELIVERY_BUYER_ID,
    ).score;
    expect(coopStandingBefore).toBeLessThan(60);
    const replay = settleDueCoopCapitalCalls(state, clock);
    expect(
      replay.notices.filter((n) => n.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(1);
    const withCash = {
      ...state,
      finance: { ...state.finance, cashCents: 2_000_000 },
      ledger: state.ledger,
    };
    const paid = invoke('pay_coop_call', withCash, {});
    expect(paid.code).toBe('OK');
    expect(
      paid.state.programsState?.funds?.[
        coopCallDebtKey(state.clock.yearIndex)
      ] ?? 0,
    ).toBe(0);
    expect(paid.state.notices.some((n) => n.code === 'COOP_CALL_PAID')).toBe(
      true,
    );
  });

  test('OB-CR-08 positive: an engine-queued failure writes down once and docks standing', async () => {
    let state = memberState(100);
    let clock = {
      ...state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
      phase: 'night' as const,
    };
    state = scheduleEngineCoopCapitalCall(state, clock);
    for (let i = 0; i < COOP_CALL_DEFERRAL_CAP + 1; i += 1) {
      clock = { ...clock, day: 44 + i * 7 };
      state = settleDueCoopCapitalCalls(state, clock);
    }
    const neighbourBefore =
      state.neighbours?.find((n) => n.id === COOP_NEIGHBOUR_ID)?.standing ?? 0;
    clock = { ...clock, day: 365 };
    state = scheduleEngineCoopFailure(state, clock);
    const written = writeDownCoopFailure(state, clock);
    expect(written.extendedSystems?.coop?.equityCents).toBe(0);
    expect(written.extendedSystems?.coop?.membershipShares).toBe(0);
    expect(
      written.neighbours?.find((n) => n.id === COOP_NEIGHBOUR_ID)?.standing,
    ).toBeLessThan(neighbourBefore);
    expect(
      written.notices.filter((n) => n.code === 'COOP_FAILURE'),
    ).toHaveLength(1);
    expect(written.notices.some((n) => n.message.includes('join_coop'))).toBe(
      true,
    );
    const again = writeDownCoopFailure(written, clock);
    expect(again.notices.filter((n) => n.code === 'COOP_FAILURE')).toHaveLength(
      1,
    );
    assertStateInvariants(written);
  });
});

describe('cooperative representative: observation, schema and cooldown', () => {
  test('OB-CR-09/10 positive: observation publishes value, standing, next action and advisory helpers', async () => {
    const state = withLot(memberState());
    const view = buildObservation(state).coop;
    if (view === undefined) throw new Error('missing coop observation');
    expect(view.valueCents).toBe(
      coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0),
    );
    expect(view.band).toBeTypeOf('string');
    expect(view.enablingTool).toBe('deliver_to_coop');
    expect(view.prerequisite).toContain('deliver_to_coop');
    expect(view.communityTermsMultiplier).toBeGreaterThan(0);
    const delivered = deliver(state);
    const after = buildObservation(delivered.state).coop;
    if (after === undefined) throw new Error('missing coop observation');
    expect(after.patronageOnDeliveredCents).toBe(
      retainedMarginCents(1000, COOP_PATRONAGE_CENTS_PER_BU),
    );
  });

  test('OB-CR-09 negative: no co-op seam means no co-op observation block', async () => {
    expect(buildObservation(buildStartingState(catalog)).coop).toBeUndefined();
  });

  test('OB-CR-11 positive/negative: co-op tool schema keys are explicit', async () => {
    expect(TOOL_ARG_KEYS_BY_NAME['deliver_to_coop']).toEqual(
      expect.arrayContaining(['lotId', 'bushels']),
    );
    expect(TOOL_ARG_KEYS_BY_NAME['schedule_coop_capital_call']).toEqual(
      expect.arrayContaining(['dueDay', 'dueYearIndex', 'callPct']),
    );
    expect(TOOL_ARG_KEYS_BY_NAME['record_coop_failure']).toBeDefined();
    const equityKeys = TOOL_ARG_KEYS_BY_NAME['get_coop_equity'] ?? [];
    expect(equityKeys).not.toContain('equityCents');
    expect(equityKeys).not.toContain('haircutPct');
    const ignored = invoke('get_coop_equity', memberState(), {
      equityCents: 1,
      haircutPct: 0.9,
    });
    expect((dataOf(ignored) as { ignoredArgs: string[] }).ignoredArgs).toEqual([
      'equityCents',
      'haircutPct',
    ]);
  });

  test('OB-CR-12 positive/negative: one published patronage rate drives both paths', async () => {
    expect(coopPatronageCents(1000)).toBe(
      Math.round(1000 * COOP_PATRONAGE_CENTS_PER_BU),
    );
    expect(coopPatronageCents(1000, 1)).toBe(1000);
    const delivered = deliver(withLot(memberState()));
    expect(
      (dataOf(delivered) as { patronagePendingCents: { totalCents: number } })
        .patronagePendingCents.totalCents,
    ).toBe(coopPatronageCents(1000));
  });

  test('OB-CR-13 positive: leaving records a departure and blocks a same-tick rejoin', async () => {
    const state = memberState();
    const neighbourBefore =
      state.neighbours?.find((n) => n.id === COOP_NEIGHBOUR_ID)?.standing ?? 0;
    const left = invoke('leave_coop', state, {});
    expect(left.code).toBe('OK');
    const coop = left.state.extendedSystems?.coop;
    if (coop === undefined) throw new Error('missing coop seam');
    expect(coop.equityCents).toBe(0);
    expect(coop.membershipShares).toBe(0);
    expect(coopDaysSinceDeparture(left.state)).toBe(0);
    const readout = dataOf(invoke('get_coop_equity', left.state, {}));
    const departed = readout['departed'] as {
      cooldownDaysRemaining: number;
    };
    expect(departed.cooldownDaysRemaining).toBe(COOP_REJOIN_COOLDOWN_DAYS);
    expect(
      left.state.neighbours?.find((n) => n.id === COOP_NEIGHBOUR_ID)?.standing,
    ).toBeLessThan(neighbourBefore);
    const rejoined = invoke('join_coop', left.state, { shares: 1 });
    expect(rejoined.code).toBe('COOP_REJOIN_COOLDOWN');
    assertStateInvariants(left.state);
  });

  test('OB-CR-13 negative: departure forfeits equity without minting cash', async () => {
    const state = memberState();
    const cashBefore = state.finance.cashCents;
    const left = invoke('leave_coop', state, {});
    expect(left.state.finance.cashCents).toBe(cashBefore);
    expect(left.state.extendedSystems?.coop?.equityCents).toBe(0);
    expect(
      left.state.ledger.postings.some((posting) =>
        posting.memo.includes('Co-op departure forfeiture'),
      ),
    ).toBe(true);
  });
});

describe('cooperative representative: delivery gates and next actions', () => {
  test('OB-CR-14: an unlisted crop is refused with the contract crop list', () => {
    const state = memberState();
    const barley: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-COOP-BARLEY',
          productId: 'barley',
          quantity: 100,
          unit: 'bu' as const,
          valueCents: 20_000,
          grade: 'US No. 1',
          moisturePct: 12,
        },
      ],
    };
    const booked = withCoopBooking(barley, 100);
    const result = invoke('deliver_to_coop', booked, {
      lotId: 'L-COOP-BARLEY',
      bushels: 100,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = dataOf(result) as { cropIds: string[] };
    expect(data.cropIds).toContain('corn');
    expect(data.cropIds).not.toContain('barley');
    expect(result.state).toBe(booked);
  });

  test('OB-CR-15: an out-of-slot delivery is refused with the published slot', () => {
    const state = withCoopBooking(withLot(memberState()));
    const afternoon: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'afternoon' },
    };
    const result = invoke('deliver_to_coop', afternoon, {
      lotId: LOT_ID,
      bushels: 1000,
    });
    expect(result.code).toBe('OUT_OF_HOURS');
    expect((dataOf(result) as { deliverySlots: string[] }).deliverySlots).toEqual(
      ['morning'],
    );
  });

  test('OB-CR-16: a delivery with no same-day booking is refused and names schedule_delivery', () => {
    const state = withLot(memberState());
    const result = invoke('deliver_to_coop', state, {
      lotId: LOT_ID,
      bushels: 1000,
    });
    expect(result.code).toBe('SLOT_REQUIRED');
    expect((dataOf(result) as { enablingTool: string }).enablingTool).toBe(
      'schedule_delivery',
    );
    expect(result.state).toBe(state);
  });

  test('OB-CR-17: a replayed settlement ticket is refused before any posting', () => {
    const first = deliver(withLot(memberState()), 500);
    expect(first.code).toBe('OK');
    const ticketId = (dataOf(first) as { settlementTicketId: string })
      .settlementTicketId;
    expect(
      first.state.extendedSystems?.marketSalePaths?.coopTickets,
    ).toContain(ticketId);
    const replay = invoke(
      'deliver_to_coop',
      withCoopBooking(first.state, 500),
      { lotId: LOT_ID, bushels: 500, settlementTicketId: ticketId },
    );
    expect(replay.code).toBe('DUPLICATE_TICKET');
    expect(
      replay.state.extendedSystems?.coop?.deliveredBushels,
    ).toBe(first.state.extendedSystems?.coop?.deliveredBushels);
  });

  test('OB-CR-18: an unauthorized acting-as operator cannot commit the farm', () => {
    const state = withCoopBooking(withLot(memberState()));
    const result = invoke('deliver_to_coop', state, {
      lotId: LOT_ID,
      bushels: 1000,
      actingAs: 'hired-hand',
    });
    expect(result.code).toBe('NO_AUTHORITY');
    expect((dataOf(result) as { enablingTool: string }).enablingTool).toBe(
      'delegate_work_order',
    );
    expect(result.state).toBe(state);
    const owner = invoke('deliver_to_coop', state, {
      lotId: LOT_ID,
      bushels: 1000,
      actingAs: ORG_OWNER_ID,
    });
    expect(owner.code).toBe('OK');
  });

  test('OB-CR-19: observation and get_coop_status publish the outstanding call', () => {
    const state = memberState(1);
    const issued = scheduleEngineCoopCapitalCall(state, {
      ...state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
      phase: 'night',
    });
    const call = issued.scheduled.find(
      (item) => item.kind === 'coop_capital_call',
    );
    if (call === undefined) throw new Error('missing scheduled call');
    const view = buildObservation(issued).coop;
    if (view === undefined) throw new Error('missing coop observation');
    expect(view.enablingTool).toBe('coop_capital_call');
    expect(view.outstandingCall).toMatchObject({
      callId: call.id,
      amountCents: call.amountCents,
      dueDay: call.dueDay,
      dueYearIndex: call.dueYearIndex,
      deferrals: 0,
      deferralCap: COOP_CALL_DEFERRAL_CAP,
    });
    const status = dataOf(invoke('get_coop_status', issued, {}));
    expect(status['outstandingCall']).toMatchObject({
      callId: call.id,
      deferrals: 0,
      deferralCap: COOP_CALL_DEFERRAL_CAP,
    });
  });

  test('OB-CR-20: a schedule_coop_capital_call year guard stops the engine re-issue', () => {
    const base = memberState(1);
    const onIssueDay: FarmState = {
      ...base,
      clock: { ...base.clock, day: COOP_CAPITAL_CALL_ISSUE_DAY },
    };
    const scheduled = invoke('schedule_coop_capital_call', onIssueDay, {});
    expect(scheduled.code).toBe('OK');
    const paid = invoke('coop_capital_call', {
      ...scheduled.state,
      finance: { ...scheduled.state.finance, cashCents: 1_000_000 },
    }, {});
    expect(paid.code).toBe('OK');
    expect(
      paid.state.scheduled.some((item) => item.kind === 'coop_capital_call'),
    ).toBe(false);
    const reissued = scheduleEngineCoopCapitalCall(paid.state, {
      ...paid.state.clock,
      day: COOP_CAPITAL_CALL_ISSUE_DAY,
      phase: 'night',
    });
    expect(
      reissued.scheduled.some((item) => item.kind === 'coop_capital_call'),
    ).toBe(false);
  });

  test('OB-CR-21: the haul matrix withdraws the co-op premium for an ineligible member', () => {
    const ineligible = withLot(memberState());
    const rows = rankHaulDestinations(ineligible, { catalog }, 'corn', 1000);
    const coopRow = rows.find((row) => row.buyerId === COOP_DELIVERY_BUYER_ID);
    expect(coopRow?.premiumCents).toBe(0);
    expect(coopRow?.premiumGateReason).toContain('standing');
    const eligible = withLot(trustedState(memberState()));
    const eligibleRows = rankHaulDestinations(
      eligible,
      { catalog },
      'corn',
      1000,
    );
    const eligibleRow = eligibleRows.find(
      (row) => row.buyerId === COOP_DELIVERY_BUYER_ID,
    );
    expect(eligibleRow?.premiumCents).toBeGreaterThan(0);
  });
});
