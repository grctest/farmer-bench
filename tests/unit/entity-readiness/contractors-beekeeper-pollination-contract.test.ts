/** Acceptance regressions for the beekeeper pollination contract fixes (BP-01..BP-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { pollinationDepositRefundOnceKey } from '../../../src/farmbench/engine/apiary-booking-fee.ts';
import {
  nextPollinationOffer,
  pollinationOffers,
} from '../../../src/farmbench/engine/apiary-contracts.ts';
import {
  type ApiaryPollinationContract,
  activePollinationContractColonyIds,
  createApiarySystem,
  effectiveHives,
  rentedHivesForField,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildObservationContext } from '../../../src/farmbench/engine/observe-views.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { COUNTERPARTY } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { derivedApiaryBuyerStanding } from '../../../src/farmbench/engine/specialty-contracts.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-beekeeper-pollination-contract]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-beekeeper-pollination-contract';

type Offer = {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly maxHives: number;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly acres?: number;
  readonly requiredHives?: number;
  readonly observationOnly?: boolean;
  readonly settlementRisk: string;
};

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function clockAt(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * PHASES.length + 3,
    },
  };
}

function apiaryEntry(id: string): FarmState['apiary'][number] {
  return {
    colony: {
      id,
      healthPct: 100,
      population: 20_000,
      honeyKg: 5,
      miteLevel: 0.1,
    },
    valueCents: 25_000,
  };
}

function pumpkinStand(
  gddAccrued: number,
  stage: 'vegetative' | 'flowering' | 'grain_fill',
) {
  return {
    ...createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued,
    stage,
  };
}

function pumpkinState(day: number, gddAccrued = 10, acres = 100): FarmState {
  const base = clockAt(buildStartingState(catalog), day);
  const fieldId = base.fields[0]?.id ?? 'field-1';
  return {
    ...base,
    apiary: [apiaryEntry('B-001')],
    fields: base.fields.map((field) =>
      field.id === fieldId
        ? {
            ...field,
            acres,
            cropStand: pumpkinStand(gddAccrued, 'vegetative'),
          }
        : field,
    ),
  };
}

function bareState(day: number): FarmState {
  const base = clockAt(buildStartingState(catalog), day);
  return {
    ...base,
    apiary: [apiaryEntry('B-001')],
    fields: base.fields.map((field) => {
      const { cropStand: _cleared, ...withoutStand } = field;
      return withoutStand;
    }),
  };
}

function contractState(
  overrides: Partial<ApiaryPollinationContract> = {},
): FarmState {
  const base = pumpkinState(100, 60);
  const fieldId = base.fields[0]?.id ?? 'field-1';
  const contract: ApiaryPollinationContract = {
    id: 'POLL-BP-TEST',
    yearIndex: 0,
    startDay: 100,
    endDay: 101,
    feeCentsPerHive: 10_000,
    colonyIds: ['B-001'],
    acceptedYearIndex: 0,
    acceptedDay: 1,
    status: 'accepted',
    ...overrides,
  } as ApiaryPollinationContract;
  return {
    ...base,
    apiarySeams: [{ colonyId: 'B-001', fieldId }],
    apiaryContracts: [contract],
  };
}

function settle(state: FarmState, day = 101): FarmState {
  return createApiarySystem(catalog.apiary).run(state, {
    completedClock: {
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * PHASES.length + 3,
    },
    seed: SEED,
  });
}

function settleWithSeed(
  state: FarmState,
  day: number,
  seed: string,
): FarmState {
  return createApiarySystem(catalog.apiary).run(state, {
    completedClock: {
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * PHASES.length + 3,
    },
    seed,
  });
}

function bloomSprayState(
  stage: 'flowering' | 'grain_fill',
  sprayed: boolean,
): FarmState {
  const base = clockAt(buildStartingState(catalog), 85);
  const fieldId = base.fields[0]?.id ?? 'field-1';
  const contract: ApiaryPollinationContract = {
    id: 'POLL-BLOOM-SPRAY',
    yearIndex: 0,
    startDay: 67,
    endDay: 85,
    feeCentsPerHive: 10_000,
    colonyIds: ['B-001'],
    acceptedYearIndex: 0,
    acceptedDay: 1,
    status: 'accepted',
    bloomOverlapDays: 5,
    standFloweringDays: 5,
  } as ApiaryPollinationContract;
  return {
    ...base,
    apiary: [apiaryEntry('B-001')],
    fields: base.fields.map((field) =>
      field.id === fieldId
        ? { ...field, acres: 100, cropStand: pumpkinStand(70, stage) }
        : field,
    ),
    apiarySeams: [{ colonyId: 'B-001', fieldId }],
    apiaryContracts: [contract],
    workOrders: sprayed
      ? [
          {
            id: 'WO-SPRAY-1',
            operation: 'spray',
            fieldId,
            status: 'complete',
            createdTick: 0,
            lastProgressTick: (72 - 1) * PHASES.length + 2,
            effectData: {
              kind: 'spray_field',
              productId: 'insecticide-generic',
            },
          } as unknown as FarmState['workOrders'][number],
        ]
      : [],
  };
}

function offersOf(state: FarmState): Offer[] {
  const result = manageApiaryContracts(
    state,
    { action: 'offers' },
    { catalog, seed: SEED },
  );
  if (result.code !== 'OK') throw new Error('offers failed');
  return (result.data as { offers: Offer[] }).offers;
}

function acceptOf(state: FarmState, offer: Offer, hiveCount = 1) {
  return manageApiaryContracts(
    state,
    {
      action: 'accept_contract',
      offerId: offer.offerId,
      hiveCount,
      ...(offer.fieldId === undefined ? {} : { fieldId: offer.fieldId }),
      ...(offer.cropId === undefined ? {} : { cropId: offer.cropId }),
    },
    { catalog, seed: SEED },
  );
}

describe('beekeeper pollination contract fixes', () => {
  test('BP-01 positive: in-bloom and in-season offers are observation-only rejects', () => {
    const inBloom = pumpkinState(100, 60);
    const offer = offersOf(inBloom)[0];
    expect(offer?.observationOnly).toBe(true);
    const rejected = acceptOf(inBloom, offer as Offer);
    expect(rejected.code).toBe('POLLINATION_WINDOW_ELAPSED');
    expect(dataOf(rejected)).toMatchObject({
      offerId: offer?.offerId,
      startDay: offer?.startDay,
    });
    expect(rejected.state.apiaryContracts).toBeUndefined();
    expect(() => assertStateInvariants(rejected.state)).not.toThrow();

    const inSeason = offersOf(bareState(100))[0];
    expect(inSeason?.observationOnly).toBe(true);
    expect(
      manageApiaryContracts(
        bareState(100),
        { action: 'accept_contract', offerId: inSeason?.offerId, hiveCount: 1 },
        { catalog, seed: SEED },
      ).code,
    ).toBe('POLLINATION_WINDOW_ELAPSED');
  });

  test('BP-01 negative: the old acceptedDay >= startDay shape still fails the invariant', () => {
    const corrupt = contractState({ startDay: 90, acceptedDay: 100 });
    expect(() => assertStateInvariants(corrupt)).toThrow(
      /pollination contract .* is invalid/,
    );
  });

  test('BP-02 positive: rented colonies credit only their contracted field', () => {
    const state = contractState();
    const fieldId = state.fields[0]?.id ?? '';
    const rented = activePollinationContractColonyIds(
      state.apiaryContracts,
      0,
      100,
    );
    expect(rented.has('B-001')).toBe(true);
    expect(rentedHivesForField(state, fieldId, 0, 100)).toBe(1);
    expect(rentedHivesForField(state, 'other-field', 0, 100)).toBe(0);
    const weather = {
      acres: 100,
      cropId: 'pumpkin',
      tMinC: 18,
      tMaxC: 28,
      windMs: 3,
      precipMm: 0,
    };
    expect(
      canonicalPollinationFactor({
        ...weather,
        effectiveHives: rentedHivesForField(state, fieldId, 0, 100),
      }),
    ).toBeGreaterThan(
      canonicalPollinationFactor({ ...weather, effectiveHives: 0 }),
    );
  });

  test('BP-02 negative: the farm-wide pool still excludes rented colonies', () => {
    const state = contractState();
    const rented = activePollinationContractColonyIds(
      state.apiaryContracts,
      0,
      100,
    );
    expect(effectiveHives(state.apiary, rented)).toBe(0);
    expect(effectiveHives(state.apiary)).toBe(1);
  });

  test('F-07 a near-empty rented colony credits proportionally on its field', () => {
    const state = contractState();
    const fieldId = state.fields[0]?.id ?? '';
    const starved: FarmState = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, population: 1 },
      })),
    };
    expect(rentedHivesForField(starved, fieldId, 0, 100)).toBeLessThan(0.01);
    expect(rentedHivesForField(state, fieldId, 0, 100)).toBe(1);
  });

  test('BP-03 positive: settlement pays a buyer cost and debits expense', () => {
    const before = contractState();
    const after = settle(before);
    const contract = after.apiaryContracts?.[0];
    const cost = contract?.settlementCents ?? 0;
    expect(cost).toBeGreaterThan(0);
    expect(after.finance.cashCents).toBe(before.finance.cashCents - cost);
    expect(
      accountBalanceCents(after.ledger, 'contractor_expense') -
        accountBalanceCents(before.ledger, 'contractor_expense'),
    ).toBe(cost);
    expect(() => assertLedgerBalanced(after.ledger)).not.toThrow();
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('BP-03 negative: the old debit-cash posting increased farm cash', () => {
    const before = contractState();
    const oldLedger = postLedgerEntry(
      before.ledger,
      before.clock,
      'Old revenue posting',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
        {
          accountId: 'livestock_sales',
          direction: 'credit',
          amountCents: 1_000,
        },
      ],
    );
    expect(accountBalanceCents(oldLedger, 'cash')).toBe(
      before.finance.cashCents + 1_000,
    );
  });

  test('BP-04 positive: offer risk survives accept, settlement and inspection', () => {
    const offer = offersOf(pumpkinState(30))[0] as Offer;
    const accepted = acceptOf(pumpkinState(30), offer);
    const signed = accepted.state.apiaryContracts?.[0];
    expect(signed?.settlementRisk).toBe(offer.settlementRisk);
    const inspected = manageApiaryContracts(
      accepted.state,
      { action: 'inspect_contracts' },
      { catalog },
    );
    expect(
      (dataOf(inspected)['contracts'] as ApiaryPollinationContract[])[0]
        ?.settlementRisk,
    ).toBe(offer.settlementRisk);

    const settled = settle(
      contractState({ settlementRisk: offer.settlementRisk }),
    );
    const settledContract = settled.apiaryContracts?.[0];
    expect(settledContract?.settlementRisk).toBe(offer.settlementRisk);
    expect(settledContract?.settlementNote).toContain('differs');
    const observation = buildObservationContext(settled, { seed: SEED });
    expect(observation.apiary[0]).toMatchObject({
      settlementRisk: offer.settlementRisk,
    });
  });

  test('BP-04 negative: a contract with no offered risk records no mismatch', () => {
    const settled = settle(contractState());
    const contract = settled.apiaryContracts?.[0];
    expect('settlementRisk' in (contract ?? {})).toBe(false);
    expect(contract?.settlementNote ?? '').not.toContain('differs');
    expect(contract?.settlementNote ?? '').not.toContain('offered settlement');
  });

  test('BP-04b the realized overlap prices the contract, not the offer label', () => {
    const afterWindow = { startDay: 99, endDay: 100 } as const;
    const full = settle(
      contractState({
        ...afterWindow,
        bloomOverlapDays: 5,
        standFloweringDays: 5,
        settlementRisk: 'projected bloom from vegetative',
      }),
    ).apiaryContracts?.[0];
    expect(full?.settlementRiskFactor).toBe(1);
    const half = settle(
      contractState({
        ...afterWindow,
        bloomOverlapDays: 2.5,
        standFloweringDays: 5,
        settlementRisk: 'crop in bloom',
      }),
    ).apiaryContracts?.[0];
    expect(half?.settlementRiskFactor).toBe(0.5);
    expect(half?.settlementCents ?? 0).toBeLessThan(full?.settlementCents ?? 0);
    const unlabelled = settle(
      contractState({
        ...afterWindow,
        bloomOverlapDays: 2.5,
        standFloweringDays: 5,
      }),
    ).apiaryContracts?.[0];
    const labelled = settle(
      contractState({
        ...afterWindow,
        bloomOverlapDays: 2.5,
        standFloweringDays: 5,
        settlementRisk: 'nectar season fallback',
      }),
    ).apiaryContracts?.[0];
    expect(unlabelled?.settlementCents).toBe(labelled?.settlementCents);
  });

  test('BP-04c no overlap settles booking at the 25% fallback', () => {
    const settled = settle(
      contractState({
        startDay: 99,
        endDay: 100,
        bloomOverlapDays: 0,
        standFloweringDays: 5,
      }),
    );
    const contract = settled.apiaryContracts?.[0];
    expect(contract?.settlementKind).toBe('booking');
    expect(contract?.settlementCents).toBe(2_500);
    assertStateInvariants(settled);
  });

  test('F-01 a bloom spray on a grain_fill stand still docks the delivery fee', () => {
    const clean = settleWithSeed(bloomSprayState('grain_fill', false), 85, '1')
      .apiaryContracts?.[0];
    const sprayed = settleWithSeed(bloomSprayState('grain_fill', true), 85, '1')
      .apiaryContracts?.[0];
    expect(clean?.bloomSpray ?? false).toBe(false);
    expect(sprayed?.bloomSpray).toBe(true);
    expect(sprayed?.sprayOrderId).toBe('WO-SPRAY-1');
    expect(sprayed?.beekeeperFeeDockShare).toBe(0.25);
    expect(sprayed?.feeFactor).toBeCloseTo(0.75, 6);
    expect(sprayed?.settlementCents ?? 0).toBeLessThan(
      clean?.settlementCents ?? 0,
    );
    // The flowering stand and the post-flowering grain_fill stand price the
    // same persisted breach identically.
    const flowering = settleWithSeed(
      bloomSprayState('flowering', true),
      85,
      '1',
    ).apiaryContracts?.[0];
    expect(flowering?.feeFactor).toBeCloseTo(sprayed?.feeFactor ?? 0, 6);
    expect(flowering?.beekeeperFeeDockShare).toBe(
      sprayed?.beekeeperFeeDockShare ?? 0,
    );
  });

  test('BP-05c a contract for another crop cannot settle against this stand', () => {
    const settled = settle(
      contractState({
        cropId: 'corn',
        bloomOverlapDays: 2,
        standFloweringDays: 2,
        startDay: 99,
        endDay: 100,
      }),
    );
    const contract = settled.apiaryContracts?.[0];
    expect(contract?.pollinationDelivered ?? false).toBe(false);
    expect(contract?.settlementKind).toBe('booking');
    const matching = settle(
      contractState({
        cropId: 'pumpkin',
        bloomOverlapDays: 2,
        standFloweringDays: 2,
        startDay: 99,
        endDay: 100,
      }),
    );
    expect(matching.apiaryContracts?.[0]?.settlementKind).toBe('delivery');
  });

  test('BP-05b a next-year contract accrues no overlap in this year', () => {
    const settled = settle(
      contractState({ yearIndex: 1, startDay: 99, endDay: 102 }),
    );
    const contract = settled.apiaryContracts?.[0];
    expect(contract?.bloomOverlapDays ?? 0).toBe(0);
    expect(contract?.standFloweringDays ?? 0).toBe(0);
  });

  test('BP-07 accepted contracts publish a countdown or settlement notice', () => {
    const open = buildObservation(contractState()).apiary?.[0];
    if (open === undefined) throw new Error('missing apiary observation');
    expect(open.contractDaysRemaining ?? 0).toBeGreaterThan(0);
    expect(open.contractSettlementDue ?? null).toBe(false);
    expect(open.contractSettlementNotice).toContain('no flowering overlap');
    const past = buildObservation(contractState({ endDay: 99 })).apiary?.[0];
    if (past === undefined) throw new Error('missing apiary observation');
    expect(past.contractSettlementDue ?? null).toBe(true);
    expect(past.contractSettlementNotice ?? '').toContain(
      'awaits Night settlement',
    );
  });

  test('BP-08 an empty offer list names the blocker', () => {
    const base: FarmState = {
      ...buildStartingState(catalog),
      apiary: [],
    };
    const result = manageApiaryContracts(
      base,
      { action: 'offers' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      offers: readonly unknown[];
      reason?: string;
      enablingTool?: string;
    };
    expect(data.offers).toEqual([]);
    expect(data.reason).toContain('no live unreserved colonies');
    expect(data.enablingTool).toBe('manage_bees');
  });

  test('BP-09 a failed stand publishes no pollination offer', () => {
    const base = contractState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const failed: FarmState = {
      ...base,
      apiaryContracts: [],
      fields: base.fields.map((candidate) =>
        candidate.id === field.id && candidate.cropStand !== undefined
          ? {
              ...candidate,
              cropStand: { ...candidate.cropStand, stage: 'failed' as const },
            }
          : candidate,
      ),
    };
    const listed = manageApiaryContracts(
      failed,
      { action: 'offers' },
      { catalog },
    );
    expect(listed.code).toBe('OK');
    const offers = (listed.data as { offers: readonly { fieldId?: string }[] })
      .offers;
    expect(offers.some((offer) => offer.fieldId === field.id)).toBe(false);
  });

  test('BP-13 a colony in an old settled and a live contract reports the live terms', () => {
    const base = contractState();
    const live = base.apiaryContracts?.[0];
    if (live === undefined) throw new Error('missing contract');
    const state: FarmState = {
      ...base,
      apiaryContracts: [
        {
          ...live,
          id: 'POLL-OLD',
          status: 'settled',
          settlementCents: 1,
          pollinationDelivered: false,
        },
        { ...live, id: 'POLL-LIVE', status: 'accepted' },
      ],
    };
    const view = buildObservation(state).apiary?.[0];
    expect(view?.contractId).toBe('POLL-LIVE');
    expect(view?.contractStatus).toBe('accepted');
  });

  test('BP-11 a delivery never settles below the booking it collected', () => {
    const settled = settle(
      contractState({
        feeCentsPerHive: 7_750,
        requiredHives: 100,
        bloomOverlapDays: 2,
        standFloweringDays: 2,
        startDay: 99,
        endDay: 100,
        feePosted: true,
        feeDepositCents: 1_938,
      }),
    );
    const contract = settled.apiaryContracts?.[0];
    expect(contract?.settlementKind).toBe('delivery');
    const bookingCents = Math.round(7_750 * 1 * 0.25);
    expect(contract?.settlementCents ?? 0).toBeGreaterThanOrEqual(bookingCents);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('BP-12 a refunded offer is no longer advertised', () => {
    const state = contractState();
    const offers = offersOf(state);
    const offer = offers[0];
    if (offer === undefined) throw new Error('no offer');
    const refunded: FarmState = {
      ...state,
      ledger: postLedgerEntry(
        state.ledger,
        state.clock,
        'apiary deposit refund',
        [
          { accountId: 'custom_work', direction: 'debit', amountCents: 1 },
          { accountId: 'cash', direction: 'credit', amountCents: 1 },
        ],
        pollinationDepositRefundOnceKey(offer.offerId),
      ),
    };
    const after = offersOf(refunded);
    expect(after.some((entry) => entry.offerId === offer.offerId)).toBe(false);
    expect(after.length).toBe(offers.length - 1);
  });

  test('BP-10 settled contracts are pruned after the retention window', () => {
    const base = contractState({
      status: 'settled',
      yearIndex: 0,
      endDay: 100,
      pollinationDelivered: true,
    });
    const runAtYear = (yearIndex: number): FarmState =>
      createApiarySystem(catalog.apiary).run(base, {
        completedClock: {
          yearIndex,
          day: 101,
          phase: 'night',
          ticks: yearIndex * 365 * PHASES.length + 100 * PHASES.length + 3,
        },
        seed: SEED,
      });
    expect(runAtYear(0).apiaryContracts?.length).toBe(1);
    // Once the settled contract is older than the retention window it leaves
    // state; its once-keys stay in the ledger.
    expect(runAtYear(5).apiaryContracts?.length).toBe(0);
  });

  test('BP-06 booking-only settlement lowers rather than raises standing', () => {
    const base = contractState();
    const first = base.apiaryContracts?.[0];
    if (first === undefined) throw new Error('missing contract');
    const settled = (delivered: boolean): FarmState => ({
      ...base,
      apiaryContracts: [
        {
          ...first,
          status: 'settled',
          pollinationDelivered: delivered,
          yearIndex: 0,
          endDay: 1,
        },
      ],
    });
    const delivered = derivedApiaryBuyerStanding(settled(true));
    const bookingOnly = derivedApiaryBuyerStanding(settled(false));
    expect(delivered.deliveredContracts).toBe(1);
    expect(bookingOnly.deliveredContracts).toBe(0);
    expect(bookingOnly.missedContracts).toBe(1);
  });

  test('BP-05d cancelling keeps pre-existing seam details', () => {
    const state = contractState();
    const withSeam: FarmState = {
      ...state,
      apiarySeams: [
        {
          colonyId: 'B-001',
          ...(state.fields[0] === undefined
            ? {}
            : { fieldId: state.fields[0].id }),
          siteKind: 'near_bloom',
          standId: 'STAND-9',
        },
      ],
    };
    const cancelled = manageApiaryContracts(
      withSeam,
      { action: 'cancel_contract', contractId: 'POLL-BP-TEST' },
      { catalog },
    );
    expect(cancelled.code).toBe('CONTRACT_CANCELLED');
    const seam = cancelled.state.apiarySeams?.find(
      (entry) => entry.colonyId === 'B-001',
    );
    // The contract's field binding is released; the seam's own details stay.
    expect(seam?.fieldId).toBeUndefined();
    expect(seam?.siteKind).toBe('near_bloom');
    expect(seam?.standId).toBe('STAND-9');
  });

  test('BP-05 positive: cancelling before the window releases colonies with no fee', () => {
    const state = contractState();
    const cancelled = manageApiaryContracts(
      state,
      { action: 'cancel_contract', contractId: 'POLL-BP-TEST' },
      { catalog },
    );
    expect(cancelled.code).toBe('CONTRACT_CANCELLED');
    expect(dataOf(cancelled)).toMatchObject({
      contractId: 'POLL-BP-TEST',
      cancellationFeeCents: 0,
      feePolicy: 'none',
    });
    expect(cancelled.state.apiaryContracts).toEqual([]);
    expect(cancelled.state.apiarySeams).toEqual([]);
    expect(effectiveHives(cancelled.state.apiary)).toBe(1);
    expect(() => assertStateInvariants(cancelled.state)).not.toThrow();
    // A caller-supplied cancellation fee is echoed, never read: the published
    // deposit-refund term is engine-derived.
    const withFee = manageApiaryContracts(
      state,
      {
        action: 'cancel_contract',
        contractId: 'POLL-BP-TEST',
        cancelFeeCents: 9_999,
      },
      { catalog },
    );
    expect(dataOf(withFee)).toMatchObject({
      ignoredArgs: ['cancelFeeCents'],
    });
  });

  test('BP-05 negative: late or settled contracts cannot be cancelled', () => {
    const late = clockAt(contractState(), 102);
    expect(
      manageApiaryContracts(
        late,
        { action: 'cancel_contract', contractId: 'POLL-BP-TEST' },
        { catalog },
      ).code,
    ).toBe('POLLINATION_WINDOW_ELAPSED');
    const settled = settle(contractState());
    expect(
      manageApiaryContracts(
        settled,
        { action: 'cancel_contract', contractId: 'POLL-BP-TEST' },
        { catalog },
      ).code,
    ).toBe('VALIDATION_ERROR');
    for (const code of [
      'NO_LIVING_COLONIES',
      'OVER_CAPACITY',
      'DUPLICATE_YEAR',
      'POLLINATION_WINDOW_ELAPSED',
      'STALE_OFFER',
    ]) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(toolStatusForCode(code), code).toBe('rejected');
    }
  });

  test('BP-06 positive: per-acre requirement sizes offers and scales the fee', () => {
    const state = pumpkinState(30);
    const offer = offersOf(state)[0] as Offer;
    expect(offer.acres).toBe(100);
    expect(offer.requiredHives).toBe(100);
    const accepted = acceptOf(state, offer);
    expect(accepted.state.apiaryContracts?.[0]?.coverageShortfall).toBe(99);

    const short = settle(contractState({ requiredHives: 100 }));
    const full = settle(contractState());
    const shortContract = short.apiaryContracts?.[0];
    const fullContract = full.apiaryContracts?.[0];
    expect(shortContract?.feeFactor).toBeLessThan(fullContract?.feeFactor ?? 0);
    expect(shortContract?.settlementCents).toBeLessThan(
      fullContract?.settlementCents ?? 0,
    );
    expect(() => assertStateInvariants(short)).not.toThrow();
  });

  test('BP-06 negative: without a persisted requirement the full fee is paid', () => {
    const full = settle(contractState());
    const contract = full.apiaryContracts?.[0];
    expect(contract?.requiredHives).toBeUndefined();
    expect(contract?.settlementCents).toBe(
      Math.round(
        (contract?.feeCentsPerHive ?? 0) *
          (contract?.fulfilledColonies ?? 0) *
          (contract?.feeFactor ?? 0),
      ),
    );
  });

  test('BP-07 positive: a pre-bloom calendar offer settles inside year zero', () => {
    const state = bareState(30);
    const offer = offersOf(state)[0] as Offer;
    expect(offer).toMatchObject({ yearIndex: 0, startDay: 60, endDay: 240 });
    // A field-less calendar offer is the documented paid rent-out path; binding
    // it to a field with no pollination-sensitive crop is now refused.
    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: offer.offerId,
        hiveCount: 1,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });

  test('BP-07 negative: after the nectar window the offer rolls to next year', () => {
    const offer = offersOf(bareState(250))[0] as Offer;
    expect(offer.yearIndex).toBe(1);
  });

  test('BP-08 positive: discovery, opportunity and delivered reputation are live', () => {
    const state = contractState();
    const observation = buildObservationContext(state, { seed: SEED });
    expect(observation.externalities.neighbours).toContainEqual(
      expect.objectContaining({
        id: 'neighbour-apiary',
        kind: 'beekeeper',
        name: 'Willow Creek Apiary',
      }),
    );
    expect(
      visibleProfitOpportunities(state).some(
        (item) =>
          item.id === 'pollination_contract' && item.tool === 'manage_bees',
      ),
    ).toBe(true);
    expect(COUNTERPARTY.beekeeper).toBe('beekeeper');

    const settled = settle(state);
    expect(
      settled.reputation?.counterparties?.[COUNTERPARTY.beekeeper]?.score ?? 0,
    ).toBeGreaterThan(50);
    expect(
      settled.neighbours?.find(
        (neighbour) => neighbour.id === 'neighbour-apiary',
      )?.standing ?? 0,
    ).toBeGreaterThan(50);
  });

  test('BP-08 negative: no beekeeper or sensitive stand publishes no opportunity', () => {
    const state = {
      ...bareState(30),
      neighbours: [],
    };
    expect(
      visibleProfitOpportunities(state).some(
        (item) => item.id === 'pollination_contract',
      ),
    ).toBe(false);
    const before = bareState(30);
    const unchanged = settle(before);
    expect(
      unchanged.reputation?.counterparties?.[COUNTERPARTY.beekeeper]?.score,
    ).toBe(before.reputation?.counterparties?.[COUNTERPARTY.beekeeper]?.score);
  });

  test('BP-09 positive: a shifted window returns the fresh offer id for retry', () => {
    const state = pumpkinState(30);
    const offer = offersOf(state)[0] as Offer;
    const staleId = `POLL-${offer.yearIndex}-${offer.fieldId}-${offer.startDay + 1}-${offer.endDay + 1}`;
    const stale = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: staleId,
        hiveCount: 1,
        fieldId: offer.fieldId,
        cropId: offer.cropId,
      },
      { catalog, seed: SEED },
    );
    expect(stale.code).toBe('STALE_OFFER');
    expect(dataOf(stale)['freshOfferId']).toBe(offer.offerId);
    expect(acceptOf(state, offer).code).toBe('OK');
  });

  test('BP-09 negative: an unrelated offer id stays a plain validation error', () => {
    const state = pumpkinState(30);
    const result = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: 'POLL-NOT-AN-OFFER', hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['freshOfferId']).toBeUndefined();
    expect(isKnownToolCode('STALE_OFFER')).toBe(true);
  });

  test('F-04 the engine owns pollination offer generation', () => {
    const state = pumpkinState(30);
    const input = { state, rules: catalog.apiary.colony, seed: SEED };
    const offer = pollinationOffers(input)[0];
    expect(offer?.offerId).toMatch(/^POLL-\d+-\S+$/);
    expect(offer?.maxHives).toBe(1);
    expect(offer?.feeCentsPerHive).toBeGreaterThan(0);
    expect(nextPollinationOffer(input)?.offerId).toBe(offer?.offerId);
  });

  test('F-08 an internal contract can be cancelled and re-accepted in the same year', () => {
    const state = pumpkinState(30);
    const offer = offersOf(state)[0] as Offer;
    const accepted = acceptOf(state, offer);
    expect(accepted.code).toBe('OK');
    const cancelled = manageApiaryContracts(
      accepted.state,
      { action: 'cancel_contract', contractId: offer.offerId },
      { catalog, seed: SEED },
    );
    expect(cancelled.code).toBe('CONTRACT_CANCELLED');
    const reaccepted = acceptOf(cancelled.state, offer);
    expect(reaccepted.code).toBe('OK');
  });

  test('F-03 the offered risk label never prices the contract and only a real factor gap reports a mismatch', () => {
    const full = settle(
      contractState({
        startDay: 99,
        endDay: 100,
        bloomOverlapDays: 5,
        standFloweringDays: 5,
        settlementRisk: 'crop in bloom',
      }),
    ).apiaryContracts?.[0];
    expect(full?.settlementRiskFactor).toBe(1);
    expect(full?.settlementNote ?? '').not.toContain('differs');

    const mismatched = settle(
      contractState({
        startDay: 99,
        endDay: 100,
        bloomOverlapDays: 5,
        standFloweringDays: 5,
        settlementRisk: 'nectar season fallback',
      }),
    ).apiaryContracts?.[0];
    expect(mismatched?.settlementCents).toBe(full?.settlementCents);
    expect(mismatched?.settlementNote ?? '').toContain('differs');
  });

  test('F-05 manage_bees declares its contract action arguments', () => {
    const tool = findTool('manage_bees');
    if (tool === undefined) throw new Error('manage_bees is not registered');
    expect(validateToolArgs(tool, { action: 'offers' }).ok).toBe(true);
    const missing = validateToolArgs(tool, { action: 'accept_contract' });
    expect(missing.ok).toBe(false);
    const missingText = JSON.stringify(missing.issues);
    expect(missingText).toContain('offerId');
    expect(missingText).toContain('hiveCount');
    expect(
      validateToolArgs(tool, {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
      }).ok,
    ).toBe(true);
    const noContract = validateToolArgs(tool, { action: 'cancel_contract' });
    expect(noContract.ok).toBe(false);
    expect(JSON.stringify(noContract.issues)).toContain('contractId');
  });

  test('F-09 the pollination opportunity requires farm colonies as well as a neighbour', () => {
    expect(
      visibleProfitOpportunities(contractState()).some(
        (item) => item.id === 'pollination_contract',
      ),
    ).toBe(true);
    const colonyLess: FarmState = { ...pumpkinState(100, 60), apiary: [] };
    expect(
      visibleProfitOpportunities(colonyLess).some(
        (item) => item.id === 'pollination_contract',
      ),
    ).toBe(false);
  });

  test("BEE-C1: accepting on the farm's own field posts no deposit or fee", () => {
    const state = pumpkinState(30);
    const offer = offersOf(state)[0] as Offer;
    const accepted = acceptOf(state, offer);
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    expect(contract?.direction).toBe('internal');
    expect(contract?.feePosted).toBe(false);
    expect(contract?.feeDepositCents).toBe(0);
    expect(accountBalanceCents(accepted.state.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
    expect(accountBalanceCents(accepted.state.ledger, 'custom_work')).toBe(
      accountBalanceCents(state.ledger, 'custom_work'),
    );
    expect(accepted.state.finance.cashCents).toBe(state.finance.cashCents);

    // Settlement records the expiry but still moves no cash in either direction.
    const settled = settle(accepted.state, offer.endDay);
    const after = settled.apiaryContracts?.[0];
    expect(after?.status).toBe('settled');
    expect(after?.settlementNote).toContain('internal pollination service');
    expect(accountBalanceCents(settled.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
    expect(accountBalanceCents(settled.ledger, 'custom_work')).toBe(
      accountBalanceCents(state.ledger, 'custom_work'),
    );
    expect(accountBalanceCents(settled.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(state.ledger, 'contractor_expense'),
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});
