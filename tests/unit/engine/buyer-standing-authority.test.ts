/**
 * WP-S01 buyer standing authority: one key, one score, one read for the
 * elevator/spot path (F30-11, G31-05).
 *
 * The one-multiplier acceptance is covered where the settlement pipeline lives;
 * this file pins the key authority that the quote, block and record paths share.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyerStandingBlock,
  buyerStandingKey,
  getBuyerStanding,
  recordBuyerSale,
  resolveBuyerStandingKey,
  SPOT_ELEVATOR_CHANNEL_ID,
  standingKeyForBuyer,
} from '../../../src/farmbench/engine/buyer-standing.ts';
import { spotQuoteForLot } from '../../../src/farmbench/engine/markets.ts';
import {
  COUNTERPARTY,
  processorReputationKey,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#buyer-standing-authority]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Starting farm carrying one saleable corn lot at the elevator. */
function stateWithCornLot(id = 'L-BSA-CORN'): FarmState {
  const base = baseState();
  return {
    ...base,
    inventory: [
      ...base.inventory.filter((lot) => lot.id !== id),
      {
        id,
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
      },
    ],
  };
}

/** State with persisted market-sale-path overrides merged over the base. */
function withSalePaths(
  state: FarmState,
  paths: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: {
        contracts: state.extendedSystems?.marketSalePaths?.contracts ?? 0,
        ...state.extendedSystems?.marketSalePaths,
        ...paths,
      },
    },
  };
}

/** State with persisted delivery-miss bushels for one funds key. */
function withMissFunds(state: FarmState, key: string, bushels: number) {
  return {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: { ...(state.programsState?.funds ?? {}), [key]: bushels },
    },
  };
}

describe('WP-S01 one standing key per buyer', () => {
  test('the spot channel, staff contact and elevator id resolve to one key', () => {
    const state = baseState();
    expect(standingKeyForBuyer(state, SPOT_ELEVATOR_CHANNEL_ID)).toBe(
      COUNTERPARTY.elevator,
    );
    expect(standingKeyForBuyer(state, COUNTERPARTY.elevatorStaff)).toBe(
      COUNTERPARTY.elevator,
    );
    expect(standingKeyForBuyer(state, COUNTERPARTY.elevator)).toBe(
      COUNTERPARTY.elevator,
    );
    expect(resolveBuyerStandingKey(state, SPOT_ELEVATOR_CHANNEL_ID)).toBe(
      standingKeyForBuyer(state, SPOT_ELEVATOR_CHANNEL_ID),
    );
  });

  test('an unrelated buyer keeps its own key', () => {
    const state = baseState();
    expect(standingKeyForBuyer(state, 'coop_contract')).toBe('coop_contract');
    expect(standingKeyForBuyer(state, 'direct_csa')).toBe('direct_csa');
    expect(buyerStandingKey('direct_csa')).toBe('direct_csa');
  });

  test('a processor id resolves through the processor authority', () => {
    const state = baseState();
    const processorId = catalog.markets.processors?.[0]?.id;
    const key = standingKeyForBuyer(state, processorReputationKey(processorId));
    expect(key).toBe(resolveBuyerStandingKey(state, COUNTERPARTY.processor));
  });
});

describe('WP-S01 one score: a sale moves the standing the next quote reads', () => {
  test('a sale recorded under the spot channel moves the elevator score', () => {
    const state = stateWithCornLot();
    const neutral = getBuyerStanding(state, COUNTERPARTY.elevator).score;
    const sold = recordBuyerSale(state, SPOT_ELEVATOR_CHANNEL_ID, 5_000_000);
    const after = getBuyerStanding(sold, COUNTERPARTY.elevator).score;
    expect(after).toBeGreaterThan(neutral);
    expect(getBuyerStanding(sold, SPOT_ELEVATOR_CHANNEL_ID).score).toBe(after);
    expect(getBuyerStanding(sold, COUNTERPARTY.elevatorStaff).score).toBe(
      after,
    );
  });

  test('the next spot quote prices the moved standing', () => {
    const state = stateWithCornLot();
    const before = spotQuoteForLot(state, 'L-BSA-CORN').priceCentsPerUnit;
    const sold = recordBuyerSale(state, SPOT_ELEVATOR_CHANNEL_ID, 5_000_000);
    const after = spotQuoteForLot(sold, 'L-BSA-CORN').priceCentsPerUnit;
    expect(after).toBeGreaterThan(before);
  });

  test('sales through every alias land on the same score', () => {
    const state = baseState();
    const viaSpot = recordBuyerSale(state, SPOT_ELEVATOR_CHANNEL_ID, 5_000_000);
    const viaStaff = recordBuyerSale(
      state,
      COUNTERPARTY.elevatorStaff,
      5_000_000,
    );
    const viaElevator = recordBuyerSale(
      state,
      COUNTERPARTY.elevator,
      5_000_000,
    );
    const score = (next: FarmState) =>
      getBuyerStanding(next, COUNTERPARTY.elevator).score;
    expect(score(viaStaff)).toBe(score(viaElevator));
    expect(score(viaSpot)).toBe(score(viaElevator));
  });
});

describe('WP-S01 legacy records under an alias still read as one buyer', () => {
  test('delivery standing persisted under the spot channel is read', () => {
    const state = withSalePaths(baseState(), {
      counterpartyStanding: { [SPOT_ELEVATOR_CHANNEL_ID]: 20 },
    });
    expect(
      getBuyerStanding(state, COUNTERPARTY.elevator).deliveryStanding,
    ).toBe(20);
    expect(
      getBuyerStanding(state, SPOT_ELEVATOR_CHANNEL_ID).deliveryStanding,
    ).toBe(20);
  });

  test('a retired delivery-miss funds balance no longer publishes a penalty', () => {
    const canonical = getBuyerStanding(
      withMissFunds(baseState(), `delivery_miss:${COUNTERPARTY.elevator}`, 100),
      COUNTERPARTY.elevator,
    );
    const aliased = getBuyerStanding(
      withMissFunds(
        baseState(),
        `delivery_miss:${SPOT_ELEVATOR_CHANNEL_ID}`,
        100,
      ),
      COUNTERPARTY.elevator,
    );
    expect('deliveryMissPenaltyCents' in canonical).toBe(false);
    expect('deliveryMissPenaltyCents' in aliased).toBe(false);
    expect(aliased.score).toBe(canonical.score);
  });
});

describe('WP-S01 a blacklisted buyer is still refused before pricing', () => {
  test('a blacklist entry under either alias blocks the one buyer', () => {
    for (const listed of [
      COUNTERPARTY.elevator,
      SPOT_ELEVATOR_CHANNEL_ID,
      COUNTERPARTY.elevatorStaff,
    ]) {
      const state = withSalePaths(baseState(), {
        blacklistedBuyers: [listed],
      });
      expect(buyerStandingBlock(state, COUNTERPARTY.elevator)?.code).toBe(
        'BUYER_SUSPENDED',
      );
      expect(buyerStandingBlock(state, SPOT_ELEVATOR_CHANNEL_ID)?.code).toBe(
        'BUYER_SUSPENDED',
      );
      expect(
        getBuyerStanding(state, COUNTERPARTY.elevator).blacklistCause,
      ).toBe('list');
    }
  });

  test('an unlisted buyer is not blocked', () => {
    expect(buyerStandingBlock(baseState(), COUNTERPARTY.elevator)).toBeNull();
  });
});
