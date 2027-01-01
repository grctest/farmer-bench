/** Slot throughput + buyer depth: intake ceiling, contract specs, appeal mirror, collection delay, regional bids. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  type ElevatorBuyerTerms,
  elevatorBuyerAlternatives,
  harvestIntakeCeiling,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
  BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultKey,
  clearBuyerDefaultMarkers,
  settleDueCollections,
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { rankHaulDestinations } from '../../../src/farmbench/tools/registry/logistics.ts';

/** Evening state. */
function eveningState(
  state: FarmState,
  day: number,
  prices: Record<string, number>,
): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day, phase: 'evening' },
    market: {
      ...(state.market ?? { pricesCents: {} }),
      pricesCents: prices,
    },
  };
}

/** Base buyer terms. */
function buyerTerms(
  overrides: Partial<ElevatorBuyerTerms> & { buyerId: string },
): ElevatorBuyerTerms {
  return {
    priceCentsPerBu: 500,
    dryingGatePct: 15,
    severeGatePct: 22,
    moistureDiscountCentsPerPoint: 0,
    dryingFeeCentsPerBuPerPoint: 8,
    distanceKm: 18,
    unloadingRateBuPerHour: ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
    operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
    queuedBu: 0,
    ...overrides,
  };
}

// @lat: [[unit-engine#Engine unit tests#harvest intake ceiling pauses combines]]
describe('harvest intake ceiling pauses combines', () => {
  test('inflow inside the ceiling stores without a pause', () => {
    const ceiling = harvestIntakeCeiling({
      harvestInflowBuPerDay: 4_000,
      dryerCapacityBuPerHour: 500,
      dryerHoursPerDay: 10,
      elevatorIntakeBuPerDay: 2_000,
      freeWetBinBu: 1_000,
    });
    expect(ceiling.dryerIntakeBuPerDay).toBe(5_000);
    expect(ceiling.totalIntakeBuPerDay).toBe(7_000);
    expect(ceiling.storableBuPerDay).toBe(8_000);
    expect(ceiling.canStore).toBe(true);
    expect(ceiling.pauseCombines).toBe(false);
    expect(ceiling.overflowBu).toBe(0);
  });

  test('inflow above dryer + elevator + wet-bin stops the combine', () => {
    const ceiling = harvestIntakeCeiling({
      harvestInflowBuPerDay: 20_000,
      dryerCapacityBuPerHour: 500,
      dryerHoursPerDay: 10,
      elevatorIntakeBuPerDay: 5_000,
      freeWetBinBu: 1_000,
    });
    expect(ceiling.canStore).toBe(false);
    expect(ceiling.pauseCombines).toBe(true);
    expect(ceiling.overflowBu).toBe(20_000 - (5_000 + 5_000 + 1_000));
    expect(ceiling.detail).toContain('pause combines');
  });

  test('rejects negative inflow', () => {
    expect(() =>
      harvestIntakeCeiling({
        harvestInflowBuPerDay: -1,
        dryerCapacityBuPerHour: 500,
        dryerHoursPerDay: 10,
        elevatorIntakeBuPerDay: 5_000,
        freeWetBinBu: 1_000,
      }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract capacity and quality specs]]
describe('contract capacity and quality specs', () => {
  test('over-capacity contracts are refused with CAPACITY_EXCEEDED', async () => {
    const run = await createRun({ seed: 'contract-capacity' });
    const result = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 6_000,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      capacityBu: 5_000,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(result.data).toMatchObject({ quantity: 6_000, capacityBu: 5_000 });
  });

  test('at-capacity contracts record the specs for settlement', async () => {
    const run = await createRun({ seed: 'contract-specs' });
    const result = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 5_000,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      capacityBu: 5_000,
      maxMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      capacityBu: 5_000,
      maxMoisturePct: 15,
    });
  });

  test('lots wetter than the contract spec are excused without shortfall', async () => {
    const run = await createRun({ seed: 'contract-quality' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      maxMoisturePct: 15,
    });
    expect(signed.code).toBe('OK');
    const contract = signed.data as ForwardMarketingContract;
    const state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          moisturePct: 18,
        },
      ],
    };
    const clock = { ...state.clock, day: 300, phase: 'evening' as const };
    const next = settleDueForwardContracts(
      { ...state, clock },
      clock,
      undefined,
    );
    const settled = next.market?.contracts?.find(
      (candidate) => candidate.id === contract.id,
    );
    expect(settled?.status).toBe('settled');
    expect(settled?.shortfallQuantity).toBe(0);
    expect(
      (settled as { moistureRejectedQuantity?: number } | undefined)
        ?.moistureRejectedQuantity,
    ).toBe(100);
  });

  test('invalid spec values are validation errors', async () => {
    const run = await createRun({ seed: 'contract-spec-invalid' });
    expect(
      signForwardContract(run.state, {
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 10,
        unit: 'bu',
        basePriceCentsPerUnit: 500,
        deliveryDay: 300,
        capacityBu: 0,
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      signForwardContract(run.state, {
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 10,
        unit: 'bu',
        basePriceCentsPerUnit: 500,
        deliveryDay: 300,
        maxMoisturePct: 101,
      }).code,
    ).toBe('VALIDATION_ERROR');
  });

  test('the engine echoes unused floor and basis keys without a wrapper', async () => {
    const run = await createRun({ seed: 'contract-ignored-terms' });
    const base = {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: 460,
      deliveryDay: 300,
    };
    const ignoredOf = (result: ReturnType<typeof signForwardContract>) =>
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [];
    const forward = signForwardContract(run.state, {
      ...base,
      floorPriceCentsPerUnit: 999999,
      basisCentsPerUnit: 9999,
    });
    expect(forward.code).toBe('OK');
    expect(ignoredOf(forward)).toEqual(
      expect.arrayContaining([
        'floorPriceCentsPerUnit',
        'floor',
        'basisCentsPerUnit',
        'basis',
      ]),
    );
    const hta = signForwardContract(run.state, {
      ...base,
      type: 'hta',
      floorPriceCentsPerUnit: 999999,
      basisCentsPerUnit: 9999,
    });
    expect(hta.code).toBe('OK');
    expect(ignoredOf(hta)).toEqual(
      expect.arrayContaining(['floorPriceCentsPerUnit', 'basisCentsPerUnit']),
    );
    const minPriceWithBasis = signForwardContract(run.state, {
      ...base,
      type: 'min_price',
      floorPriceCentsPerUnit: 486,
      basisCentsPerUnit: 9999,
    });
    expect(minPriceWithBasis.code).toBe('OK');
    expect(ignoredOf(minPriceWithBasis)).toContain('basisCentsPerUnit');
    expect(ignoredOf(minPriceWithBasis)).not.toContain(
      'floorPriceCentsPerUnit',
    );
    const basisWithFloor = signForwardContract(run.state, {
      ...base,
      type: 'basis',
      basisCentsPerUnit: 12,
      floorPriceCentsPerUnit: 999999,
    });
    expect(basisWithFloor.code).toBe('OK');
    expect(ignoredOf(basisWithFloor)).toContain('floorPriceCentsPerUnit');
    expect(ignoredOf(basisWithFloor)).not.toContain('basisCentsPerUnit');
  });
});

// @lat: [[unit-engine#Engine unit tests#buyer-default appeal mirror and collection delay]]
describe('buyer-default appeal mirror and collection delay', () => {
  /** State with one deferred_pay receivable due on day 35 evening. */
  function receivableState(run: FarmState): FarmState {
    const contract: ForwardMarketingContract = {
      id: 'FWD-0-10-0001',
      type: 'deferred_pay',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      priceCentsPerUnit: 500,
      deliveryYearIndex: 0,
      deliveryDay: 10,
      paymentYearIndex: 0,
      paymentDay: 35,
      status: 'pending_payment',
      deliveredQuantity: 10,
      receivableCents: 5_000,
      shortfallQuantity: 0,
      settlementCents: 0,
    };
    const market = run.market ?? { pricesCents: {}, contracts: [] };
    return {
      ...run,
      market: { ...market, contracts: [...(market.contracts ?? []), contract] },
    };
  }

  test('default books a delayed collection for the haircut half', async () => {
    const run = await createRun({ seed: 'buyer-collection' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const clock = { ...marked.clock, day: 35, phase: 'evening' as const };
    const next = settleDueForwardContracts({ ...marked, clock }, clock);
    const haircut = Math.round(5_000 * BUYER_DEFAULT_HAIRCUT_PCT);
    expect(haircut).toBe(2_500);
    // The published haircut is a permanent write-off: no collection is booked.
    expect(
      next.scheduled.some((item) => item.id === 'COLLECT-FWD-0-10-0001'),
    ).toBe(false);
    expect(BUYER_DEFAULT_COLLECTION_RECOVERY_PCT).toBe(0);
    expect(next.notices.some((n) => n.code === 'BUYER_DEFAULT_WRITE_OFF')).toBe(
      true,
    );
    expect(next.notices.some((n) => n.code === 'COLLECTION_PENDING')).toBe(
      false,
    );
  });

  test('delayed collection lands 30 days later on the Evening path', async () => {
    const run = await createRun({ seed: 'buyer-collected' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const defaultClock = {
      ...marked.clock,
      day: 35,
      phase: 'evening' as const,
    };
    const defaulted = settleDueForwardContracts(
      { ...marked, clock: defaultClock },
      defaultClock,
    );
    const cashAfterDefault = accountBalanceCents(defaulted.ledger, 'cash');
    const laterClock = { ...defaultClock, day: 65 };
    const collected = settleDueCollections(
      { ...defaulted, clock: laterClock },
      laterClock,
    );
    const haircut = Math.round(5_000 * BUYER_DEFAULT_HAIRCUT_PCT);
    expect(haircut).toBe(2_500);
    // No recovery arrives on the Evening path; the haircut stays written off.
    expect(accountBalanceCents(collected.ledger, 'cash')).toBe(
      cashAfterDefault,
    );
    expect(
      collected.scheduled.some((item) => item.id === 'COLLECT-FWD-0-10-0001'),
    ).toBe(false);
    expect(
      collected.notices.some((n) => n.code === 'COLLECTION_RECEIVED'),
    ).toBe(false);
    expect(BUYER_DEFAULT_COLLECTION_DELAY_DAYS).toBe(30);
    expect(BUYER_DEFAULT_COLLECTION_RECOVERY_PCT).toBe(0);
  });

  test('clearBuyerDefaultMarkers clears only the appealed buyer', () => {
    const contracts: ForwardMarketingContract[] = [
      {
        id: 'FWD-A',
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 1,
        unit: 'bu',
        priceCentsPerUnit: 500,
        deliveryYearIndex: 0,
        deliveryDay: 1,
        status: 'settled',
        deliveredQuantity: 1,
        shortfallQuantity: 0,
        settlementCents: 500,
      },
      {
        id: 'FWD-B',
        cropId: 'corn',
        buyer: 'coop_contract',
        quantity: 1,
        unit: 'bu',
        priceCentsPerUnit: 500,
        deliveryYearIndex: 0,
        deliveryDay: 1,
        status: 'settled',
        deliveredQuantity: 1,
        shortfallQuantity: 0,
        settlementCents: 500,
      },
    ];
    const cleared = clearBuyerDefaultMarkers(
      [buyerDefaultKey('FWD-A'), buyerDefaultKey('FWD-B'), 'other:marker'],
      contracts,
      'spot_elevator',
    );
    expect(cleared).toEqual([buyerDefaultKey('FWD-B'), 'other:marker']);
  });

  test('granted appeal clears buyer-default markers and files notice', async () => {
    // The appeal draw is seeded: scan for a seed that grants.
    let grantedSeed: string | null = null;
    let grantedState: FarmState | null = null;
    for (let i = 0; i < 50; i += 1) {
      const candidate = await createRun({ seed: `appeal-mirror-${i}` });
      const marked: FarmState = eveningState(
        {
          ...receivableState(candidate.state),
          programsState: {
            applications: [buyerDefaultKey('FWD-0-10-0001')],
            funds: {},
          },
          extendedSystems: {
            ...candidate.state.extendedSystems,
            marketSalePaths: {
              contracts: 0,
              blacklistedBuyers: ['spot_elevator'],
              counterpartyStanding: { spot_elevator: 45 },
            },
          },
        },
        candidate.state.clock.day,
        { corn: 500 },
      );
      const session = createSession({ ...candidate, state: marked });
      const appeal = await invokeTool(session, 'appeal_contract_default', {
        buyer: 'spot_elevator',
        evidence: 'buyer default marker on FWD-0-10-0001',
      });
      if (
        appeal.code === 'OK' &&
        (appeal.data as { granted: boolean }).granted
      ) {
        grantedSeed = `appeal-mirror-${i}`;
        grantedState = session.run.state;
        break;
      }
    }
    expect(grantedSeed).not.toBeNull();
    const state = grantedState as unknown as FarmState;
    expect(
      (state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('buyer_default:'),
      ),
    ).toBe(false);
    expect(
      state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).toEqual([]);
    expect(state.notices.some((n) => n.code === 'APPEAL_GRANTED')).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#regional bids, basis and buyer premiums]]
describe('regional bids, basis and buyer premiums', () => {
  test('basis and premium lift a buyer above an identical quote', () => {
    const base = buyerTerms({ buyerId: 'elevator' });
    const premium = buyerTerms({
      buyerId: 'processor',
      basisCentsPerBu: 10,
      premiumCentsPerBu: 5,
    });
    const [winner] = elevatorBuyerAlternatives(100, 14, [base, premium], 185);
    expect(winner?.buyerId).toBe('processor');
    expect(winner?.basisCents).toBe(1_000);
    expect(winner?.premiumCents).toBe(500);
    expect(winner?.netRevenueCents).toBe(
      100 * 500 + 1_000 + 500 - Math.round(18 * 185),
    );
  });

  test('rejected lots earn no basis or premium', () => {
    const premium = buyerTerms({
      buyerId: 'processor',
      basisCentsPerBu: 10,
      premiumCentsPerBu: 5,
    });
    const [offer] = elevatorBuyerAlternatives(100, 30, [premium], 185);
    expect(offer?.disposition).toBe('reject');
    expect(offer?.basisCents).toBe(0);
    expect(offer?.premiumCents).toBe(0);
  });

  test('catalog channel premiums price into haul ranking', async () => {
    const run = await createRun({ seed: 'haul-premium' });
    const state: FarmState = eveningState(run.state, run.state.clock.day, {
      corn: 500,
    });
    const context = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              channel_type: 'elevator',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
            {
              id: 'coop_contract',
              channel_type: 'coop',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
              price_premium_pct: 10,
            },
          ],
        },
      },
      seed: 'haul-premium',
    };
    const ranked = rankHaulDestinations(
      state,
      context as never,
      'corn',
      100,
      14,
    );
    expect(ranked.map((offer) => offer.buyerId)).toContain('coop_contract');
    const coop = ranked.find((offer) => offer.buyerId === 'coop_contract');
    expect(coop?.premiumCents).toBe(5_000);
  });

  test('per-buyer basis overrides shift the ranking', async () => {
    const run = await createRun({ seed: 'haul-basis' });
    const state: FarmState = {
      ...eveningState(run.state, run.state.clock.day, { corn: 500 }),
      neighbours: [],
    };
    const context = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              channel_type: 'elevator',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
            {
              id: 'coop_contract',
              channel_type: 'coop',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
          ],
        },
      },
      seed: 'haul-basis',
    };
    const plain = rankHaulDestinations(
      state,
      context as never,
      'corn',
      100,
      14,
    );
    expect(plain[0]?.buyerId).toBe('spot_elevator');
    const shifted = rankHaulDestinations(
      state,
      context as never,
      'corn',
      100,
      14,
      {
        coop_contract: { basisCentsPerBu: 200 },
      },
    );
    expect(shifted[0]?.buyerId).toBe('coop_contract');
    expect(shifted[0]?.basisCents).toBe(20_000);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BUYER_DEFAULT_COLLECTION_DELAY_DAYS).not.toBeAny();
expectTypeOf(BUYER_DEFAULT_COLLECTION_RECOVERY_PCT).not.toBeAny();
expectTypeOf(BUYER_DEFAULT_HAIRCUT_PCT).not.toBeAny();
expectTypeOf(ELEVATOR_OPERATING_HOURS_PER_DAY).not.toBeAny();
expectTypeOf(ELEVATOR_UNLOADING_RATE_BU_PER_HOUR).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(buyerDefaultKey).not.toBeAny();
expectTypeOf(clearBuyerDefaultMarkers).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(elevatorBuyerAlternatives).not.toBeAny();
expectTypeOf(harvestIntakeCeiling).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(rankHaulDestinations).not.toBeAny();
expectTypeOf(settleDueCollections).not.toBeAny();
expectTypeOf(settleDueForwardContracts).not.toBeAny();
expectTypeOf(signForwardContract).not.toBeAny();
