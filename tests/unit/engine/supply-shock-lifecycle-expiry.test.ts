/** Supply-shock tick and lifecycle expiry: shock revalidation, automatic expiry, settlement and cleanup. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemEnrollmentRecord,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import { placeInputOrder } from '../../../src/farmbench/engine/input-market.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { createNegotiationSession } from '../../../src/farmbench/engine/negotiation.ts';
import { postWorkOrderCosts } from '../../../src/farmbench/engine/scheduler/index.ts';
import type {
  FarmState,
  LandAuctionLotState,
  RentRenegotiationState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSupplyShockRecord,
  createSupplyShockSystem,
  revalidateSupplyShockExposure,
} from '../../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
};

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#supply-shock tick and revalidation]]
describe('supply-shock tick and revalidation', () => {
  test('work-order fuel costs stop using a shock on its expiry date', async () => {
    const run = await createRun({ seed: 'shock-expiry-work-order' });
    const definition = run.catalog.supplyShocks?.shocks.find(
      (entry) => entry.id === 'shock-fuel-rationing',
    );
    if (definition === undefined) throw new TypeError('missing fuel shock');
    const record = createSupplyShockRecord({
      id: 'SS-FUEL-EXPIRED',
      definition,
      clock: { yearIndex: 0, day: 1 },
      seed: run.seed,
    });
    const expiredRecord = {
      ...record,
      expiresYearIndex: 0,
      expiresDay: 5,
    };
    const clock = clockOn(run.state.clock.yearIndex, 5, run.state.clock.phase);
    const state: FarmState = {
      ...run.state,
      clock,
      supplyShocks: { records: [expiredRecord] },
    };
    const baseline = postWorkOrderCosts(
      { ...state, supplyShocks: { records: [] } },
      { id: 'WO-EXPIRED-SHOCK' } as never,
      10,
      0,
      clock,
    );
    const settled = postWorkOrderCosts(
      state,
      { id: 'WO-EXPIRED-SHOCK' } as never,
      10,
      0,
      clock,
    );
    expect(accountBalanceCents(settled.ledger, 'fuel')).toBe(
      accountBalanceCents(baseline.ledger, 'fuel'),
    );
  });

  test('rolls shocks once per year, expires them and emits notices', async () => {
    const run = await createRun({ seed: 'shock-system' });
    const definitions = run.catalog.supplyShocks?.shocks ?? [];
    expect(definitions.length).toBeGreaterThan(0);
    const system = createSupplyShockSystem({
      definitions,
      products: run.catalog.products,
      frequencyMultiplier: 100,
      seed: run.seed,
    });
    const first = system.run(run.state, {
      completedClock: { ...run.state.clock, day: 1, phase: 'morning' },
      seed: run.seed,
    });
    expect(first.supplyShocks?.records).toHaveLength(definitions.length);
    expect(
      first.supplyShocks?.records?.every(
        (record) => record.status === 'active',
      ),
    ).toBe(true);
    expect(
      first.notices.filter((notice) => notice.code === 'SUPPLY_SHOCK_STARTED'),
    ).toHaveLength(definitions.length);

    const repeated = system.run(first, {
      completedClock: { ...first.clock, day: 2, phase: 'morning' },
      seed: run.seed,
    });
    expect(repeated.supplyShocks?.records).toHaveLength(definitions.length);

    const quiet = createSupplyShockSystem({
      definitions,
      products: run.catalog.products,
      frequencyMultiplier: 0,
      seed: run.seed,
    });
    const expired = quiet.run(repeated, {
      completedClock: {
        ...repeated.clock,
        yearIndex: 1,
        day: 1,
        phase: 'morning',
      },
      seed: run.seed,
    });
    expect(
      expired.supplyShocks?.records?.every(
        (record) => record.status === 'expired',
      ),
    ).toBe(true);
    expect(
      expired.notices.filter(
        (notice) => notice.code === 'SUPPLY_SHOCK_EXPIRED',
      ),
    ).toHaveLength(definitions.length);
  });

  test('advances shocks from the markets tick when the catalog is wired', async () => {
    const run = await createRun({ seed: 'shock-market-tick' });
    const supplyShocks = run.catalog.supplyShocks;
    if (supplyShocks === undefined) throw new TypeError('missing shocks');
    const definitions = supplyShocks.shocks;
    const marketSystem = createMarketSystem(run.catalog.grainHandling, {
      supplyShocks,
      products: run.catalog.products,
      supplyShockFrequencyMultiplier: 100,
    });
    const next = marketSystem.run(run.state, {
      completedClock: { ...run.state.clock, day: 1, phase: 'morning' },
      seed: run.seed,
    });
    expect(next.supplyShocks?.records).toHaveLength(definitions.length);
    expect(
      next.supplyShocks?.records?.every((record) => record.status === 'active'),
    ).toBe(true);
  });

  test('revalidates pending purchases and delays bridge-exposed contracts', async () => {
    const run = await createRun({ seed: 'shock-revalidate' });
    const definitions = run.catalog.supplyShocks?.shocks ?? [];
    const fuel = definitions.find(
      (entry) => entry.id === 'shock-fuel-rationing',
    );
    const bridge = definitions.find(
      (entry) => entry.id === 'shock-bridge-closure',
    );
    if (fuel === undefined || bridge === undefined) {
      throw new TypeError('missing shock definitions');
    }
    const clock = { yearIndex: 0, day: 1 };
    const fuelRecord = createSupplyShockRecord({
      id: 'SS-FUEL',
      definition: fuel,
      clock,
      seed: run.seed,
    });
    const bridgeRecord = createSupplyShockRecord({
      id: 'SS-BRIDGE',
      definition: bridge,
      clock,
      seed: run.seed,
    });
    const diesel = run.catalog.products.products.find(
      (product) => product.category === 'fuel',
    );
    if (diesel === undefined) throw new TypeError('missing fuel product');
    const state: FarmState = {
      ...run.state,
      supplyShocks: {
        records: [fuelRecord, bridgeRecord],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
      scheduled: [
        {
          id: 'PO-SHOCK',
          dueDay: 5,
          dueYearIndex: 0,
          kind: 'input_delivery',
          amountCents: 10_000,
          productId: diesel.id,
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'L-PO-SHOCK',
          supplierId: 'fuel_terminal',
        },
      ],
      market: {
        ...(run.state.market ?? { pricesCents: {} }),
        contracts: [
          {
            id: 'FWD-SHOCK',
            type: 'forward',
            cropId: 'corn',
            buyer: 'buyer-1',
            quantity: 1_000,
            unit: 'bu',
            priceCentsPerUnit: 500,
            deliveryYearIndex: 0,
            deliveryDay: 3,
            status: 'open',
            deliveredQuantity: 0,
            shortfallQuantity: 0,
            settlementCents: null,
          },
        ],
      },
    };
    const result = revalidateSupplyShockExposure({
      state,
      clock,
      active: [fuelRecord, bridgeRecord],
      started: [fuelRecord, bridgeRecord],
      products: run.catalog.products,
    });
    expect(result.adjustedOrderIds).toEqual(['PO-SHOCK']);
    const order = result.state.scheduled.find((item) => item.id === 'PO-SHOCK');
    expect(order).toMatchObject({ quantity: 60, amountCents: 6_000 });
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents + 4_000,
    );
    expect(result.delayedContractIds).toEqual(['FWD-SHOCK']);
    const contract = result.state.market?.contracts?.[0];
    expect(
      contract?.deliveryYearIndex === 0 && contract.deliveryDay === 3,
    ).toBe(false);
    assertLedgerBalanced(result.state.ledger);
  });

  test('new input orders pay active shock prices and are rationed', async () => {
    const run = await createRun({ seed: 'shock-order' });
    const definitions = run.catalog.supplyShocks?.shocks ?? [];
    const fuel = definitions.find(
      (entry) => entry.id === 'shock-fuel-rationing',
    );
    if (fuel === undefined) throw new TypeError('missing fuel shock');
    const diesel = run.catalog.products.products.find(
      (product) => product.category === 'fuel',
    );
    const supplier = run.catalog.products.supplier_policies.find((policy) =>
      policy.product_categories.includes('fuel'),
    );
    if (diesel === undefined || supplier === undefined) {
      throw new TypeError('missing fuel product or supplier');
    }
    const record = createSupplyShockRecord({
      id: 'SS-FUEL',
      definition: fuel,
      clock: { yearIndex: 0, day: 1 },
      seed: run.seed,
    });
    const state: FarmState = {
      ...run.state,
      supplyShocks: {
        records: [record],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
    };
    const result = placeInputOrder(state, diesel, supplier, 100);
    expect(result.code).toBe('PARTIAL_FILL');
    expect(result.data).toMatchObject({
      requestedQuantity: 100,
      // Neutral supplier standing fills the full request; the 60% shock
      // rationing then cuts the fill to 60.
      fulfilledQuantity: 60,
      priceMultiplier: 1.5,
      rationingPct: 60,
      unitPriceCents: Math.round(diesel.base_price.amount_cents * 1.5),
    });
    assertLedgerBalanced(result.state.ledger);
  });
});

// @lat: [[unit-engine#Engine unit tests#automatic lifecycle expiry and settlement]]
describe('automatic lifecycle expiry and settlement', () => {
  test('expires negotiation offers and closes stale land auctions', async () => {
    const run = await createRun({ seed: 'lifecycle-land' });
    const profile = run.catalog.negotiation?.profiles[0];
    if (profile === undefined)
      throw new TypeError('missing negotiation profile');
    const session = createNegotiationSession({
      seed: run.seed,
      sessionId: 'N-EXP',
      profile,
      counterpartyId: 'supplier-1',
      subjectKind: 'input',
      fairPriceCents: 10_000,
      openedYearIndex: 0,
      openedDay: 1,
    });
    const lot: LandAuctionLotState = {
      id: 'AUC-EXP',
      parcelId: 'parcel-1',
      kind: 'rent',
      acres: 40,
      openingBidCents: 20_000,
      opensYearIndex: 0,
      opensDay: 1,
      closesYearIndex: 0,
      closesDay: 5,
      status: 'open',
    };
    const renegotiation: RentRenegotiationState = {
      id: 'RENEG-EXP',
      leaseId: 'lease-1',
      requestedYearIndex: 0,
      requestedDay: 1,
      currentRentCents: 100_000,
      proposedRentCents: 90_000,
      status: 'pending',
    };
    const state: FarmState = {
      ...run.state,
      negotiation: { sessions: [session] },
      landAuctions: { lots: [lot], renegotiations: [renegotiation] },
    };
    const result = advanceFinancialLifecycles(state, {
      ...state.clock,
      yearIndex: 0,
      day: 16,
      phase: 'night',
    });
    expect(result.expiredNegotiationIds).toEqual(['N-EXP']);
    expect(result.state.negotiation?.sessions?.[0]?.status).toBe('expired');
    expect(result.closedAuctionIds).toEqual(['AUC-EXP']);
    expect(result.state.landAuctions?.lots?.[0]?.status).toBe('closed');
    expect(result.expiredRenegotiationIds).toEqual(['RENEG-EXP']);
    expect(result.state.landAuctions?.renegotiations?.[0]?.status).toBe(
      'expired',
    );
  });

  test('settles expiring options and releases short margin', async () => {
    const run = await createRun({ seed: 'lifecycle-options' });
    const context = { catalog: run.catalog, seed: run.seed };
    const long = tool(
      'open_option',
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
        expiresDay: 20,
      },
      context,
    );
    expect(long.code).toBe('OK');
    const short = tool(
      'open_option',
      long.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'short',
        quantity: 5_000,
        strikeCentsPerUnit: 600,
        expiresDay: 20,
      },
      context,
    );
    expect(short.code).toBe('OK');
    const cashBefore = short.state.finance.cashCents;
    const state: FarmState = {
      ...short.state,
      clock: clockOn(short.state.clock.yearIndex, 20, 'night'),
      leases: { agreements: [] },
      market: {
        ...(short.state.market ?? { pricesCents: {} }),
        pricesCents: {
          ...(short.state.market?.pricesCents ?? {}),
          corn: 560,
        },
      },
    };
    const next = advanceFinancialLifecycles(state, state.clock).state;
    expect(next.options?.positions?.map((position) => position.status)).toEqual(
      ['exercised', 'expired'],
    );
    expect(accountBalanceCents(next.ledger, 'margin')).toBe(0);
    expect(next.finance.cashCents).toBe(cashBefore + 300_000 + 450_000);
    assertLedgerBalanced(next.ledger);
  });

  test('auto-assigns in-the-money short options and returns margin', async () => {
    const run = await createRun({ seed: 'lifecycle-short-assignment' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = tool(
      'open_option',
      {
        ...run.state,
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-HEDGE-CORN',
            productId: 'corn',
            quantity: 5_000,
            unit: 'bu',
            valueCents: 2_500_000,
          },
        ],
      },
      {
        contractId: 'opt-corn-call-dec',
        side: 'short',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
        expiresDay: 20,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    const cashBefore = opened.state.finance.cashCents;
    const state: FarmState = {
      ...opened.state,
      clock: { ...opened.state.clock, day: 20, phase: 'night' },
      market: {
        ...(opened.state.market ?? { pricesCents: {} }),
        pricesCents: {
          ...(opened.state.market?.pricesCents ?? {}),
          corn: 560,
        },
      },
    };
    const next = advanceFinancialLifecycles(state, state.clock).state;
    expect(next.options?.positions?.[0]?.status).toBe('exercised');
    expect(accountBalanceCents(next.ledger, 'margin')).toBe(0);
    expect(next.finance.cashCents).toBe(cashBefore + 375_000 - 300_000);
    assertLedgerBalanced(next.ledger);
  });

  test('settles verified ecosystem credits and expires enrolled records', async () => {
    const run = await createRun({ seed: 'lifecycle-ecosystem' });
    const program = run.catalog.ecosystemMarkets?.programs.find(
      (entry) => entry.id === 'eco-carbon-cover',
    );
    if (program === undefined) throw new TypeError('missing ecosystem program');
    const enrolled = ecosystemEnrollmentRecord({
      id: 'ECO-OPEN',
      program,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 50,
      yearIndex: 0,
      day: 1,
    });
    const verified = verifyEcosystemCredits({
      record: {
        ...enrolled,
        id: 'ECO-VERIFIED',
        status: 'verified',
        endsYearIndex: 0,
        endsDay: 5,
        creditsIssued: 10,
      },
      program,
      yearIndex: 0,
      day: 1,
      practiceVerified: true,
    });
    const state: FarmState = {
      ...run.state,
      leases: { agreements: [] },
      ecosystemMarkets: {
        records: [
          { ...enrolled, endsYearIndex: 0, endsDay: 5 },
          {
            ...verified,
            creditsIssued: 10,
            endsYearIndex: 0,
            endsDay: 5,
          },
        ],
      },
    };
    const paymentCents = ecosystemCreditPaymentCents(program, 10);
    const next = advanceFinancialLifecycles(
      state,
      { ...state.clock, yearIndex: 0, day: 5, phase: 'night' },
      { ecosystemPrograms: [program] },
    ).state;
    expect(next.finance.cashCents).toBe(state.finance.cashCents + paymentCents);
    expect(
      next.ecosystemMarkets?.records?.map((record) => record.status),
    ).toEqual(['expired', 'expired']);
    expect(next.ecosystemMarkets?.records?.[1]?.note).toBe('credits settled');
    assertLedgerBalanced(next.ledger);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(advanceFinancialLifecycles).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createMarketSystem).not.toBeAny();
expectTypeOf(createNegotiationSession).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSupplyShockRecord).not.toBeAny();
expectTypeOf(createSupplyShockSystem).not.toBeAny();
expectTypeOf(ecosystemCreditPaymentCents).not.toBeAny();
expectTypeOf(ecosystemEnrollmentRecord).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(placeInputOrder).not.toBeAny();
expectTypeOf(revalidateSupplyShockExposure).not.toBeAny();
expectTypeOf(verifyEcosystemCredits).not.toBeAny();
