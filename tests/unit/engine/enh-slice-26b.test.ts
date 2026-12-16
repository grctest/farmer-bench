/**
 * Slice 26b: banded-blacklist disclosure, quantity-scaled lot disposal,
 * settlement-parity buyer ranking and the single delivery-miss penalty rate.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../../src/farmbench/engine/buyer-standing.ts';
import {
  elevatorBuyerAlternatives,
  type ElevatorBuyerTerms,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  LOT_DISPOSAL_COST_CENTS,
  LOT_DISPOSAL_MAX_CENTS,
  disposeRefusedLot,
  lotDisposalCostCents,
  refusedLotDisposal,
} from '../../../src/farmbench/engine/food-safety.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { DELIVERY_MISS_PENALTY_CENTS_PER_BU } from '../../../src/farmbench/engine/market-system.ts';
import {
  COUNTERPARTY,
  adjustReputation,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-26b]]
const catalog = await loadCatalogBundle();

/** Starting farm whose elevator counterparty has been driven into the band. */
function bandBlacklistedState(): FarmState {
  const lowered = adjustReputation(
    buildStartingState(catalog),
    COUNTERPARTY.elevator,
    -100,
    'slice-26b band blacklist',
  );
  const paths = lowered.extendedSystems?.marketSalePaths;
  return {
    ...lowered,
    extendedSystems: {
      ...lowered.extendedSystems,
      marketSalePaths: {
        ...paths,
        contracts: paths?.contracts ?? 0,
        blacklistedBuyers: [],
        counterpartyStanding: {},
      },
    },
  };
}

/** Starting farm with the elevator on the persisted blacklist. */
function listBlacklistedState(): FarmState {
  const base = buildStartingState(catalog);
  const paths = base.extendedSystems?.marketSalePaths;
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      marketSalePaths: {
        ...paths,
        contracts: paths?.contracts ?? 0,
        blacklistedBuyers: [COUNTERPARTY.elevator],
      },
    },
  };
}

/** Condemned egg lot with a chosen quantity. */
function condemnedLot(id: string, quantity: number): InventoryLotState {
  return {
    id,
    productId: 'eggs',
    quantity,
    unit: 'egg',
    valueCents: 0,
    grade: 'cull',
  };
}

/** Starting farm carrying one extra lot in inventory. */
function stateWithLot(lot: InventoryLotState): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, inventory: [...base.inventory, lot] };
}

/** Buyer terms with a neutral default and overridable fields. */
function buyerTerms(
  overrides: Partial<ElevatorBuyerTerms> = {},
): ElevatorBuyerTerms {
  return {
    buyerId: 'elevator',
    priceCentsPerBu: 500,
    dryingGatePct: 15,
    severeGatePct: 20,
    moistureDiscountCentsPerPoint: 0,
    dryingFeeCentsPerBuPerPoint: 0,
    distanceKm: 0,
    unloadingRateBuPerHour: 500,
    operatingHoursPerDay: 10,
    queuedBu: 0,
    ...overrides,
  };
}

describe('NEW-01: a score-band blacklist is not sent to a dead-end appeal', () => {
  test('a band blacklist points at the standing readout, not the appeal', () => {
    const state = bandBlacklistedState();
    const standing = getBuyerStanding(state, COUNTERPARTY.elevator);
    expect(standing.blacklisted).toBe(true);
    expect(standing.blacklistCause).toBe('band');
    expect(buyerStandingBlock(state, COUNTERPARTY.elevator)).toEqual({
      code: 'BUYER_SUSPENDED',
      enablingTool: 'get_market_standing',
    });
  });

  test('a persisted blacklist keeps the appeal', () => {
    const state = listBlacklistedState();
    const standing = getBuyerStanding(state, COUNTERPARTY.elevator);
    expect(standing.blacklistCause).toBe('list');
    expect(buyerStandingBlock(state, COUNTERPARTY.elevator)).toEqual({
      code: 'BUYER_SUSPENDED',
      enablingTool: 'appeal_contract_default',
    });
  });

  test('a listed buyer with a band hit keeps the working appeal', () => {
    const banded = bandBlacklistedState();
    const paths = banded.extendedSystems?.marketSalePaths;
    const both: FarmState = {
      ...banded,
      extendedSystems: {
        ...banded.extendedSystems,
        marketSalePaths: {
          ...paths,
          contracts: paths?.contracts ?? 0,
          blacklistedBuyers: [COUNTERPARTY.elevator],
        },
      },
    };
    expect(getBuyerStanding(both, COUNTERPARTY.elevator).blacklistCause).toBe(
      'list',
    );
    expect(buyerStandingBlock(both, COUNTERPARTY.elevator)?.enablingTool).toBe(
      'appeal_contract_default',
    );
  });

  test('a clean buyer has no block and no blacklist cause', () => {
    const state = buildStartingState(catalog);
    const standing = getBuyerStanding(state, COUNTERPARTY.elevator);
    expect(standing.blacklistCause).toBeNull();
    expect(standing.blacklisted).toBe(false);
    expect(buyerStandingBlock(state, COUNTERPARTY.elevator)).toBeNull();
  });
});

describe('F-01: refused-lot disposal scales with the lot instead of a flat fee', () => {
  test('the cost is monotonic between the published floor and cap', () => {
    expect(lotDisposalCostCents({ quantity: 1 })).toBe(
      LOT_DISPOSAL_COST_CENTS,
    );
    const small = lotDisposalCostCents({ quantity: 100 });
    const medium = lotDisposalCostCents({ quantity: 1_000 });
    const large = lotDisposalCostCents({ quantity: 10_000_000 });
    expect(small).toBe(LOT_DISPOSAL_COST_CENTS);
    expect(medium).toBeGreaterThan(small);
    expect(large).toBe(LOT_DISPOSAL_MAX_CENTS);
  });

  test('a non-positive or non-finite quantity keeps the floor', () => {
    expect(lotDisposalCostCents({ quantity: 0 })).toBe(
      LOT_DISPOSAL_COST_CENTS,
    );
    expect(lotDisposalCostCents({ quantity: -5 })).toBe(
      LOT_DISPOSAL_COST_CENTS,
    );
    expect(lotDisposalCostCents({ quantity: Number.NaN })).toBe(
      LOT_DISPOSAL_COST_CENTS,
    );
  });

  test('the refusal quote uses the lot only when one is supplied', () => {
    const block = { code: 'UNSOUND_LOT' as const, enablingTool: 'sample_lot' };
    expect(refusedLotDisposal(block)?.disposalCostCents).toBe(
      LOT_DISPOSAL_COST_CENTS,
    );
    expect(
      refusedLotDisposal(block, [], { quantity: 1_000 })?.disposalCostCents,
    ).toBe(5_000);
  });

  test('the posted disposal is the scaled cost and posts once', () => {
    const lot = condemnedLot('L-SLICE-26B-DISPOSAL', 10_000);
    const state = stateWithLot(lot);
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const first = disposeRefusedLot(state, lot.id, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.disposalCostCents).toBe(lotDisposalCostCents(lot));
    expect(first.data.disposalCostCents).toBe(LOT_DISPOSAL_MAX_CENTS);
    expect(first.state.finance.cashCents).toBe(
      cashBefore - first.data.disposalCostCents,
    );
    expect(first.state.inventory.some((entry) => entry.id === lot.id)).toBe(
      false,
    );
    const replay = disposeRefusedLot(first.state, lot.id, first.state.clock);
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('NO_SUCH_LOT');
  });

  test('a sound lot is still refused', () => {
    const lot: InventoryLotState = {
      ...condemnedLot('L-SLICE-26B-SOUND', 100),
      grade: 'US No. 1',
    };
    const state = stateWithLot(lot);
    const result = disposeRefusedLot(state, lot.id, state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('LOT_NOT_REFUSED');
    expect(state.inventory.some((entry) => entry.id === lot.id)).toBe(true);
  });
});

describe('F14 NEW-02: ranked buyer net matches settlement on moisture terms', () => {
  test('a configured moisture discount is reported but not priced', () => {
    const offers = elevatorBuyerAlternatives(
      1_000,
      18,
      [
        buyerTerms({ buyerId: 'no-discount', moistureDiscountCentsPerPoint: 0 }),
        buyerTerms({ buyerId: 'discount', moistureDiscountCentsPerPoint: 5 }),
      ],
      0,
    );
    const plain = offers.find((offer) => offer.buyerId === 'no-discount');
    const discounted = offers.find((offer) => offer.buyerId === 'discount');
    expect(plain).toBeDefined();
    expect(discounted).toBeDefined();
    if (plain === undefined || discounted === undefined) return;
    expect(discounted.discountCents).toBeGreaterThan(0);
    expect(discounted.netRevenueCents).toBe(plain.netRevenueCents);
  });

  test('drying fees still price into the ranked net', () => {
    const offers = elevatorBuyerAlternatives(
      1_000,
      18,
      [
        buyerTerms({ buyerId: 'cheap-drying', dryingFeeCentsPerBuPerPoint: 1 }),
        buyerTerms({ buyerId: 'dear-drying', dryingFeeCentsPerBuPerPoint: 5 }),
      ],
      0,
    );
    const cheap = offers.find((offer) => offer.buyerId === 'cheap-drying');
    const dear = offers.find((offer) => offer.buyerId === 'dear-drying');
    expect(cheap).toBeDefined();
    expect(dear).toBeDefined();
    if (cheap === undefined || dear === undefined) return;
    expect(dear.dryingCents).toBeGreaterThan(cheap.dryingCents);
    expect(dear.netRevenueCents).toBeLessThan(cheap.netRevenueCents);
  });
});

describe('NEW-01 (07): delivery-miss penalty has one published rate', () => {
  test('standing prices the shared market-system rate', () => {
    expect(DELIVERY_MISS_PENALTY_CENTS_PER_BU).toBe(8);
    const base = buildStartingState(catalog);
    const missed: FarmState = {
      ...base,
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          [`delivery_miss:${COUNTERPARTY.elevator}`]: 100,
        },
      },
    };
    expect(
      getBuyerStanding(missed, COUNTERPARTY.elevator)
        .deliveryMissPenaltyCents,
    ).toBe(100 * DELIVERY_MISS_PENALTY_CENTS_PER_BU);
  });
});
