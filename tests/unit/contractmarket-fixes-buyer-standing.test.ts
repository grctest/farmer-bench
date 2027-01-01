/** Contract/market fixes: named buyer standing and negotiation identity (EB-03). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  buyerStandingBlock,
  buyerStandingKey,
  getBuyerStanding,
  recordBuyerSale,
} from '../../src/farmbench/engine/buyer-standing.ts';
import { COUNTERPARTY } from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#contractmarket-fixes-buyer-standing]]
const catalog = await loadCatalogBundle();
if (catalog.negotiation === undefined) {
  throw new TypeError('test catalog is missing negotiation profiles');
}
const context = { catalog, seed: 'contractmarket-buyer-standing' };

/** Invokes a registered tool the way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Tool result payload as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('EB-03 named buyer contact shares the elevator standing authority', () => {
  test('the staff id resolves to the elevator standing key', () => {
    expect(buyerStandingKey(COUNTERPARTY.elevatorStaff)).toBe(
      COUNTERPARTY.elevator,
    );
    expect(buyerStandingKey('spot_elevator')).toBe('spot_elevator');
    expect(buyerStandingKey(COUNTERPARTY.processor)).toBe(
      COUNTERPARTY.processor,
    );
  });

  test('a real elevator sale moves the named contact standing with it', () => {
    const base = buildStartingState(catalog);
    const neutral = getBuyerStanding(base, COUNTERPARTY.elevatorStaff).score;
    const sold = recordBuyerSale(base, COUNTERPARTY.elevator, 5_000_000);
    const elevatorScore = getBuyerStanding(sold, COUNTERPARTY.elevator).score;
    expect(elevatorScore).toBeGreaterThan(neutral);
    expect(getBuyerStanding(sold, COUNTERPARTY.elevatorStaff).score).toBe(
      elevatorScore,
    );
  });

  test('a negotiation settled through the staff id records elevator standing', () => {
    const base = buildStartingState(catalog);
    const sold = recordBuyerSale(base, COUNTERPARTY.elevatorStaff, 5_000_000);
    expect(getBuyerStanding(sold, COUNTERPARTY.elevator).score).toBe(
      getBuyerStanding(
        recordBuyerSale(base, COUNTERPARTY.elevator, 5_000_000),
        COUNTERPARTY.elevator,
      ).score,
    );
  });

  test('blacklist and delivery-miss penalties are read from one authority', () => {
    const base = buildStartingState(catalog);
    const blocked: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: {
          contracts: base.extendedSystems?.marketSalePaths?.contracts ?? 0,
          blacklistedBuyers: [COUNTERPARTY.elevator],
        },
      },
    };
    expect(buyerStandingBlock(blocked, COUNTERPARTY.elevatorStaff)?.code).toBe(
      'BUYER_SUSPENDED',
    );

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
    // The `delivery_miss:` funds key is retired; standing no longer publishes
    // an always-zero money-shaped penalty, and the dead funds balance cannot
    // move the score.
    const standing = getBuyerStanding(missed, COUNTERPARTY.elevatorStaff);
    expect('deliveryMissPenaltyCents' in standing).toBe(false);
    expect(standing.score).toBe(
      getBuyerStanding(base, COUNTERPARTY.elevator).score,
    );
  });

  test('a buyer negotiation uses the elevator score after a sale', () => {
    const sold = recordBuyerSale(
      buildStartingState(catalog),
      COUNTERPARTY.elevator,
      5_000_000,
    );
    const opened = invoke('open_negotiation', sold, {
      counterpartyKind: 'buyer',
      counterpartyId: 'buyer',
      subjectKind: 'output',
      subjectId: 'corn',
    });
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    expect(session?.counterpartyId).toBe(COUNTERPARTY.elevatorStaff);
    expect(session?.relationshipScore).toBe(
      getBuyerStanding(sold, COUNTERPARTY.elevator).score,
    );
    expect(dataOf(opened)['ignoredArgs']).toContain('counterpartyId');
  });
});
