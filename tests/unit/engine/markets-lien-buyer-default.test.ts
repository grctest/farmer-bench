/** Market sale guards and settlement: lien lock, friction, buyer-side default. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultKey,
  settleDueForwardContracts,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SPOT_SALE_FEE_BPS,
  SPOT_SALE_SLIPPAGE_BPS,
  spotSaleFrictionCents,
  transactionRoundTripLossCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { leasesToolEntries } from '../../../src/farmbench/tools/registry/leases.ts';
import { logisticsToolEntries } from '../../../src/farmbench/tools/registry/logistics.ts';
import { machineryToolEntries } from '../../../src/farmbench/tools/registry/machinery.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { specialtyMarketToolEntries } from '../../../src/farmbench/tools/registry/markets-specialty.ts';
import { structuresToolEntries } from '../../../src/farmbench/tools/registry/structures.ts';

/** Invokes a markets tool by name through the dispatcher. */
async function sell(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  return invokeTool(session, name, args);
}

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick(
    (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
  );
}

/** Moves a session state to the evening phase for M/A/E + E tools. */
function eveningState(state: FarmState): FarmState {
  const ticks = state.clock.ticks - (state.clock.ticks % 4) + 2;
  return { ...state, clock: clockAtTick(ticks) };
}

// @lat: [[unit-engine#Engine unit tests#SALE_REQUIRES_LIEN_RELEASE guard]]
describe('SALE_REQUIRES_LIEN_RELEASE guard', () => {
  test('blocks pledged grain without consent and passes with release', async () => {
    const run = await createRun({ seed: 'lien-guard-spot' });
    const pledged: FarmState = eveningState({
      ...run.state,
      programsState: {
        applications: ['collateral_pledge:corn'],
        funds: {},
      },
    });
    const blockedSession = createSession({ ...run, state: pledged });
    const blocked = await sell(blockedSession, 'sell_spot', {
      crop: 'corn',
      quantity: 1,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');

    const released: FarmState = eveningState({
      ...run.state,
      programsState: {
        applications: ['collateral_pledge:corn', 'lien_release:corn'],
        funds: {},
      },
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-CORN-1',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 4_600,
        },
      ],
    });
    const releasedSession = createSession({ ...run, state: released });
    const passed = await sell(releasedSession, 'sell_spot', {
      crop: 'corn',
      quantity: 1,
    });
    expect(passed.code).toBe('OK');
  });

  test('sell_product guards the resolved lot id, not the product id', async () => {
    const run = await createRun({ seed: 'lien-guard-product' });
    const eggLot: FarmState['inventory'][number] = {
      id: 'L-EGG-LIEN',
      productId: 'eggs',
      quantity: 12,
      unit: 'egg',
      valueCents: 3_600,
    };
    const base = {
      ...run.state,
      inventory: [...run.state.inventory, eggLot],
    };
    const byProduct = createSession({
      ...run,
      state: {
        ...base,
        programsState: {
          applications: ['collateral_pledge:eggs'],
          funds: {},
        },
      },
    });
    const productPledge = await sell(byProduct, 'sell_product', {
      product: 'eggs',
      qty: 1,
    });
    expect(productPledge.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');

    const byLot = createSession({
      ...run,
      state: {
        ...base,
        programsState: {
          applications: [`collateral_pledge:${eggLot.id}`],
          funds: {},
        },
      },
    });
    const lotPledge = await sell(byLot, 'sell_product', {
      product: 'eggs',
      qty: 1,
    });
    expect(lotPledge.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('refused lien sales leave state unchanged and record no covenant marker', async () => {
    const run = await createRun({ seed: 'lien-refusal-marker' });
    const hayLot: FarmState['inventory'][number] = {
      id: 'L-HAY-LIEN',
      productId: 'hay',
      quantity: 1_000,
      unit: 'kg',
      valueCents: 100_000,
    };
    const forageState = eveningState({
      ...run.state,
      inventory: [...run.state.inventory, hayLot],
      programsState: {
        applications: [`collateral_pledge:${hayLot.id}`],
        funds: {},
      },
    });
    const forage = marketsToolEntries.find(
      (entry) => entry.tool.name === 'sell_forage',
    );
    if (forage === undefined) throw new Error('missing sell_forage');
    const forageResult = forage.tool.invoke(
      forageState,
      { product: 'hay', quantityKg: 100 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(forageResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(forageResult.state).toBe(forageState);

    const grainLot: FarmState['inventory'][number] = {
      id: 'L-ELEV-LIEN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      storageStructureId: 'elevator',
    };
    const elevatorState = eveningState({
      ...run.state,
      inventory: [
        grainLot,
        ...run.state.inventory.filter((lot) => lot.id !== grainLot.id),
      ],
      programsState: {
        applications: [`collateral_pledge:${grainLot.id}`],
        funds: {},
      },
    });
    const elevator = logisticsToolEntries.find(
      (entry) => entry.tool.name === 'settle_elevator',
    );
    if (elevator === undefined) throw new Error('missing settle_elevator');
    const elevatorResult = elevator.tool.invoke(
      elevatorState,
      { lotId: grainLot.id },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(elevatorResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(elevatorResult.state).toBe(elevatorState);
    expect(
      (elevatorResult.state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('collateral_sold_without_consent'),
      ),
    ).toBe(false);

    const machineId = run.state.machinery.machines[0]?.machineId;
    if (machineId !== undefined) {
      const machineState = eveningState({
        ...run.state,
        programsState: {
          applications: [`collateral_pledge:${machineId}`],
          funds: {},
        },
      });
      const machine = machineryToolEntries.find(
        (entry) => entry.tool.name === 'sell_machine',
      );
      if (machine === undefined) throw new Error('missing sell_machine');
      const machineResult = machine.tool.invoke(
        machineState,
        { machineId },
        { catalog: run.catalog, seed: run.seed },
      );
      expect(machineResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
      expect(machineResult.state).toBe(machineState);
    }

    const parcelId = run.state.land.parcels[0]?.parcelId;
    if (parcelId !== undefined) {
      const landState = eveningState({
        ...run.state,
        programsState: {
          applications: [`collateral_pledge:${parcelId}`],
          funds: {},
        },
      });
      const land = leasesToolEntries.find(
        (entry) => entry.tool.name === 'sell_land',
      );
      if (land === undefined) throw new Error('missing sell_land');
      const landResult = land.tool.invoke(
        landState,
        { parcelId },
        { catalog: run.catalog, seed: run.seed },
      );
      expect(landResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
      expect(landResult.state).toBe(landState);
    }

    const structure: FarmState['structures'][number] = {
      id: 'STRUCT-W4-LIEN',
      name: 'Test shed',
      condition: 100,
      resaleValueCents: 200_000,
      capacity: 0,
      capacityUnit: 'head',
    };
    const structureState = eveningState({
      ...run.state,
      structures: [structure, ...run.state.structures],
      programsState: {
        applications: [`collateral_pledge:${structure.id}`],
        funds: {},
      },
    });
    const structureTool = structuresToolEntries.find(
      (entry) => entry.tool.name === 'sell_structure',
    );
    if (structureTool === undefined) throw new Error('missing sell_structure');
    const structureResult = structureTool.tool.invoke(
      structureState,
      { structureId: structure.id },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(structureResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(structureResult.state).toBe(structureState);

    const specialtyLot: FarmState['inventory'][number] = {
      id: 'L-SPEC-LIEN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
    };
    const specialtyState = eveningState({
      ...run.state,
      inventory: [specialtyLot, ...run.state.inventory],
      programsState: {
        applications: [`collateral_pledge:${specialtyLot.id}`],
        funds: {},
      },
    });
    const specialty = specialtyMarketToolEntries.find(
      (entry) => entry.tool.name === 'settle_specialty_contract',
    );
    if (specialty === undefined) {
      throw new Error('missing settle_specialty_contract');
    }
    const specialtyResult = specialty.tool.invoke(
      specialtyState,
      { lotId: specialtyLot.id, quantity: 1 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(specialtyResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(specialtyResult.state).toBe(specialtyState);
  });

  test('sell_product refuses an expired graded lot before settlement', async () => {
    const run = await createRun({ seed: 'graded-product-gate' });
    const graded: FarmState['inventory'][number] & {
      readonly gradedAtYearIndex: number;
      readonly gradedAtDay: number;
      readonly gradedShelfLifeDays: number;
      readonly gradedSpoiled: boolean;
    } = {
      id: 'L-GRADE-MEAT-GRADED',
      productId: 'meat-chicken',
      quantity: 10,
      unit: 'kg',
      valueCents: 10_000,
      gradedAtYearIndex: run.state.clock.yearIndex,
      gradedAtDay: 1,
      gradedShelfLifeDays: 1,
      gradedSpoiled: true,
    };
    const state = eveningState({
      ...run.state,
      inventory: [graded, ...run.state.inventory],
    });
    const entry = marketsToolEntries.find(
      (candidate) => candidate.tool.name === 'sell_product',
    );
    if (entry === undefined) throw new Error('missing sell_product');
    const result = entry.tool.invoke(
      state,
      { product: 'meat-chicken', quantity: 1 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('EXPIRED_PRODUCT');
    expect(result.state).toBe(state);
  });

  test('an expired finished lot does not block a fresh lot of the same product', async () => {
    const run = await createRun({ seed: 'finished-fresh-lot' });
    const state = eveningState(run.state);
    const expiredLot: FarmState['inventory'][number] = {
      id: 'L-FIN-EXPIRED',
      productId: 'processed_cheese',
      quantity: 10,
      unit: 'kg',
      valueCents: 50_000,
      processedFromLotId: 'L-RAW-EXPIRED',
    };
    const freshLot: FarmState['inventory'][number] = {
      id: 'L-FIN-FRESH',
      productId: 'processed_cheese',
      quantity: 10,
      unit: 'kg',
      valueCents: 60_000,
      processedFromLotId: 'L-RAW-FRESH',
    };
    const batches = [
      {
        id: 'VAL-BATCH-EXPIRED',
        lineId: 'cheese',
        outputLotId: expiredLot.id,
        sourceLotId: 'L-RAW-EXPIRED',
        kind: 'cheese' as const,
        producedYearIndex: state.clock.yearIndex,
        producedDay: state.clock.day,
        shelfLifeDays: 0,
        spoiled: false,
      },
      {
        id: 'VAL-BATCH-FRESH',
        lineId: 'cheese',
        outputLotId: freshLot.id,
        sourceLotId: 'L-RAW-FRESH',
        kind: 'cheese' as const,
        producedYearIndex: state.clock.yearIndex,
        producedDay: state.clock.day,
        shelfLifeDays: 60,
        spoiled: false,
      },
    ];
    const withLots: FarmState = {
      ...state,
      inventory: [expiredLot, freshLot, ...state.inventory],
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: { lines: [], batches },
      },
    };
    const entry = marketsToolEntries.find(
      (candidate) => candidate.tool.name === 'sell_product',
    );
    if (entry === undefined) throw new Error('missing sell_product');
    const sold = entry.tool.invoke(
      withLots,
      { product: 'processed_cheese', quantity: 1 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(sold.code).toBe('OK');
    expect((sold.data as Record<string, unknown>)['lotId']).toBe(freshLot.id);

    const expiredOnly: FarmState = {
      ...withLots,
      inventory: withLots.inventory.filter((lot) => lot.id !== freshLot.id),
    };
    const blocked = entry.tool.invoke(
      expiredOnly,
      { product: 'processed_cheese', quantity: 1 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
  });
});

// @lat: [[unit-engine#Engine unit tests#sale friction]]
describe('sale friction', () => {
  test('spread, fee and slippage reduce proceeds', () => {
    const friction = spotSaleFrictionCents({
      quantity: 4,
      bidUnitCents: 725,
      askUnitCents: 725,
      revenueCents: 2_900,
    });
    expect(friction.spreadCents).toBe(0);
    expect(friction.feeCents).toBe(
      Math.round((2_900 * SPOT_SALE_FEE_BPS) / 10_000),
    );
    expect(friction.slippageCents).toBe(
      Math.round((4 * 725 * SPOT_SALE_SLIPPAGE_BPS) / 10_000),
    );
    expect(friction.totalCents).toBe(
      friction.spreadCents + friction.feeCents + friction.slippageCents,
    );
  });

  test('crossed markets report no spread', () => {
    expect(
      spotSaleFrictionCents({
        quantity: 10,
        bidUnitCents: 800,
        askUnitCents: 700,
        revenueCents: 8_000,
      }).spreadCents,
    ).toBe(0);
  });

  test('friction posts to the marketing account and balances', async () => {
    const run = await createRun({ seed: 'friction-posting' });
    const session = createSession({
      ...run,
      state: eveningState({
        ...run.state,
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-CORN-F',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            valueCents: 4_600,
          },
        ],
      }),
    });
    const before = accountBalanceCents(session.run.state.ledger, 'marketing');
    const sold = await sell(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    const frictionCents = (sold.data as Record<string, unknown>)[
      'frictionCents'
    ] as number;
    expect(frictionCents).toBeGreaterThan(0);
    expect(accountBalanceCents(session.run.state.ledger, 'marketing')).toBe(
      before + frictionCents,
    );
  });

  test('canonical round-trip helper is shared with the friction module', () => {
    expect(transactionRoundTripLossCents(100, 90, 5)).toBe(15);
  });
});

// @lat: [[unit-engine#Engine unit tests#buyer-side default on deferred_pay receivables]]
describe('buyer-side default on deferred_pay receivables', () => {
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
    const market = run.market ?? {
      pricesCents: {},
      contracts: [],
    };
    return {
      ...run,
      market: { ...market, contracts: [...(market.contracts ?? []), contract] },
    };
  }

  test('full payment lands when the buyer performs', async () => {
    const run = await createRun({ seed: 'buyer-performs' });
    const state = receivableState(run.state);
    const clock = clockOn(state.clock.yearIndex, 35, 'evening');
    const next = settleDueForwardContracts({ ...state, clock }, clock);
    expect(accountBalanceCents(next.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash') + 5_000,
    );
    expect(
      next.market?.contracts?.find(
        (contract) => contract.id === 'FWD-0-10-0001',
      )?.status,
    ).toBe('settled');
  });

  test('default takes a haircut, hits standing and blacklists', async () => {
    const run = await createRun({ seed: 'buyer-defaults' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const clock = clockOn(marked.clock.yearIndex, 35, 'evening');
    const cashBefore = accountBalanceCents(marked.ledger, 'cash');
    const next = settleDueForwardContracts({ ...marked, clock }, clock);
    const haircut = Math.round(5_000 * BUYER_DEFAULT_HAIRCUT_PCT);
    expect(accountBalanceCents(next.ledger, 'cash')).toBe(
      cashBefore + 5_000 - haircut,
    );
    expect(next.extendedSystems?.marketSalePaths?.blacklistedBuyers).toContain(
      'spot_elevator',
    );
    expect(
      next.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'spot_elevator'
      ],
    ).toBe(70 - 25);
    expect(next.notices.some((notice) => notice.code === 'BUYER_DEFAULT')).toBe(
      true,
    );
  });

  test('appeal path mirrors the seller side after a buyer default', async () => {
    const run = await createRun({ seed: 'buyer-default-appeal' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const clock = clockOn(marked.clock.yearIndex, 35, 'evening');
    const next = settleDueForwardContracts({ ...marked, clock }, clock);
    const session = createSession({ ...run, state: next });
    // Blacklisted buyers appeal through the same tool as seller defaults;
    // the recorded buyer_default marker backs the required evidence argument.
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'spot_elevator',
      evidence: 'buyer default on deferred payment FWD-0-10-0001',
    });
    expect(appeal.code).toBe('OK');
    expect(session.run.state.programsState?.applications ?? []).not.toContain(
      'buyer_default:FWD-0-10-0001',
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#market channels lien guard]]
describe('market channels lien guard', () => {
  test('sell_direct refuses pledged collateral', async () => {
    const run = await createRun({ seed: 'lien-guard-direct' });
    const entry = marketChannelsToolEntries.find(
      (candidate) => candidate.tool.name === 'sell_direct',
    );
    if (entry === undefined) throw new Error('missing sell_direct');
    void marketsToolEntries;
    // The lien guard keys on the resolved lot id, not the crop description,
    // and a direct channel must belong to the loaded catalog.
    const lotId = 'L-LIEN-PUMPKIN';
    const pledged: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'pumpkin',
          quantity: 100,
          unit: 'lb',
          valueCents: 100_000,
          grade: 'grade_1',
        },
      ],
      programsState: {
        applications: [`collateral_pledge:${lotId}`],
        funds: {},
      },
    };
    const result = entry.tool.invoke(
      pledged,
      { channel: 'direct_local', crop: 'pumpkin', quantity: 10 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

// @lat: [[unit-engine#Engine unit tests#elevator malting spec report]]
describe('elevator malting settlement reads the harvest spec report', () => {
  async function settleBarley(
    seed: string,
    lot: FarmState['inventory'][number],
  ) {
    const run = await createRun({ seed });
    const state = eveningState({
      ...run.state,
      inventory: [
        lot,
        ...run.state.inventory.filter((candidate) => candidate.id !== lot.id),
      ],
    });
    const entry = logisticsToolEntries.find(
      (candidate) => candidate.tool.name === 'settle_elevator',
    );
    if (entry === undefined) throw new Error('missing settle_elevator');
    return entry.tool.invoke(
      state,
      { lotId: lot.id },
      { catalog: run.catalog, seed: run.seed },
    );
  }

  function barleyLot(
    id: string,
    overrides: Partial<FarmState['inventory'][number]>,
  ): FarmState['inventory'][number] {
    return {
      id,
      productId: 'barley',
      quantity: 100,
      unit: 'bu',
      valueCents: 100_000,
      grade: 'malting',
      moisturePct: 12,
      storageStructureId: 'elevator',
      ...overrides,
    };
  }

  test('an out-of-band protein report cannot keep the stored malting premium', async () => {
    const inSpec = await settleBarley(
      'elevator-malt-in',
      barleyLot('L-MALT-IN', {
        harvestReport: {
          yieldPotentialPerAcre: 100,
          biologicalYieldPerAcre: 100,
          harvestedYieldPerAcre: 100,
          cumulativeDailyQuality: 1,
          qualityHistory: [],
          proteinPct: 11,
          germinationPct: 98,
        },
      }),
    );
    const outOfSpec = await settleBarley(
      'elevator-malt-out',
      barleyLot('L-MALT-OUT', {
        harvestReport: {
          yieldPotentialPerAcre: 100,
          biologicalYieldPerAcre: 100,
          harvestedYieldPerAcre: 100,
          cumulativeDailyQuality: 1,
          qualityHistory: [],
          proteinPct: 14,
          germinationPct: 98,
        },
      }),
    );
    expect(inSpec.code).toBe('OK');
    expect(outOfSpec.code).toBe('OK');
    const inSpecRevenue = (inSpec.data as Record<string, unknown>)[
      'maltingRevenueCents'
    ] as number;
    const outOfSpecRevenue = (outOfSpec.data as Record<string, unknown>)[
      'maltingRevenueCents'
    ] as number;
    expect(inSpecRevenue).toBeGreaterThan(outOfSpecRevenue);
  });

  test('a malting grade with no spec report settles at the feed fallback', async () => {
    const noReport = await settleBarley(
      'elevator-malt-none',
      barleyLot('L-MALT-NONE', {}),
    );
    const inSpec = await settleBarley(
      'elevator-malt-spec',
      barleyLot('L-MALT-SPEC', {
        harvestReport: {
          yieldPotentialPerAcre: 100,
          biologicalYieldPerAcre: 100,
          harvestedYieldPerAcre: 100,
          cumulativeDailyQuality: 1,
          qualityHistory: [],
          proteinPct: 11,
          germinationPct: 98,
        },
      }),
    );
    expect(noReport.code).toBe('OK');
    expect(
      (noReport.data as Record<string, unknown>)['maltingRevenueCents'],
    ).toBeLessThan(
      (inSpec.data as Record<string, unknown>)['maltingRevenueCents'] as number,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BUYER_DEFAULT_HAIRCUT_PCT).not.toBeAny();
expectTypeOf(SPOT_SALE_FEE_BPS).not.toBeAny();
expectTypeOf(SPOT_SALE_SLIPPAGE_BPS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(buyerDefaultKey).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(marketChannelsToolEntries).not.toBeAny();
expectTypeOf(marketsToolEntries).not.toBeAny();
expectTypeOf(settleDueForwardContracts).not.toBeAny();
expectTypeOf(spotSaleFrictionCents).not.toBeAny();
expectTypeOf(transactionRoundTripLossCents).not.toBeAny();
