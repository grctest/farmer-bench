/** Dealer quote wiring: forged caller prices are echoed, never authoritative. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { dealerEquipmentRecommendation } from '../src/farmbench/engine/equipment-advice.ts';
import { accountBalanceCents } from '../src/farmbench/engine/ledger.ts';
import { AUCTION_RELIST_COST_CENTS } from '../src/farmbench/engine/machinery.ts';
import { equipmentDealerQuote } from '../src/farmbench/engine/quote.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { machineryToolEntries } from '../src/farmbench/tools/registry/machinery.ts';
import { auctionToolEntries } from '../src/farmbench/tools/registry/machinery-auction.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationResult,
} from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#dealer-quote]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function tool(name: string): OrderedToolDefinition {
  const entries = [...machineryToolEntries, ...auctionToolEntries];
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  return tool(name).tool.invoke(state, args, {
    catalog,
    seed: 'dealer-quote-seed',
  });
}

describe('dealer quote authority', () => {
  test('forged price keys are echoed while prices stay catalog-derived', () => {
    const state = baseState();
    const plain = equipmentDealerQuote(state, catalog);
    const forged = equipmentDealerQuote(state, catalog, {
      priceCents: 1,
      rateBps: 1,
      newPriceCents: 2,
      usedPriceCents: 3,
      relistFeeCents: 4,
      repairQuoteCents: 5,
    });
    expect(forged.ignoredArgs).toEqual([
      'priceCents',
      'rateBps',
      'newPriceCents',
      'usedPriceCents',
      'relistFeeCents',
      'repairQuoteCents',
    ]);
    expect(forged.newPriceCents).toBe(plain.newPriceCents);
    expect(forged.usedPriceCents).toBe(plain.usedPriceCents);
    expect(forged.relistFeeCents).toBe(plain.relistFeeCents);
    expect(forged.financing?.rateBps).toBe(plain.financing?.rateBps);
  });

  test('the new/used branch is a reproducible seeded draw', () => {
    const machines = catalog.equipment.machines;
    const first = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.65,
      precision: 1,
      machines,
      seed: 'fixed-seed',
    });
    const again = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.65,
      precision: 1,
      machines,
      seed: 'fixed-seed',
    });
    expect(first).toEqual(again);
    const low = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.2,
      precision: 0.2,
      machines,
    });
    const high = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.9,
      precision: 0.9,
      machines,
    });
    expect(low?.confidence).toBeLessThan(high?.confidence ?? 0);
  });
});

describe('dealer quote wiring in dealer tools', () => {
  test('buy_machine echoes forged prices and keeps the catalog price', () => {
    const state = baseState();
    const row = catalog.equipment.machines.find(
      (item) => item.id === 'stone_picker',
    );
    if (row === undefined) throw new Error('missing catalog stone picker');
    const result = invoke('buy_machine', state, {
      equipmentId: 'stone_picker',
      used: true,
      priceCents: 1,
      newPriceCents: 1,
      rateBps: 1,
      repairQuoteCents: 1,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['purchasePriceCents']).toBe(row.used_price_cents);
    expect(data['ignoredArgs']).toEqual(
      expect.arrayContaining([
        'priceCents',
        'newPriceCents',
        'rateBps',
        'repairQuoteCents',
      ]),
    );
    expect(data['dealerQuote']).toBeDefined();
  });

  test('auction listing and settlement echo forged prices without repricing', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const plain = invoke('list_machine_auction', state, {
      machineId: machine.machineId,
    });
    const forged = invoke('list_machine_auction', state, {
      machineId: machine.machineId,
      priceCents: 1,
      relistFeeCents: 1,
    });
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['ignoredArgs']).toEqual(
      expect.arrayContaining(['priceCents', 'relistFeeCents']),
    );
    const listing = dataOf(plain)['listing'] as { readonly id: string };
    const settled = invoke('settle_machine_auction', plain.state, {
      listingId: listing.id,
      priceCents: 1,
    });
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['ignoredArgs']).toContain('priceCents');
  });

  test('the failed settlement posts the shared fee and a relist is fee-free despite a forged caller fee', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const listed = invoke('list_machine_auction', state, {
      machineId: machine.machineId,
      reservePriceCents: 999_999_999,
    });
    const listing = dataOf(listed)['listing'] as { readonly id: string };
    const failed = invoke('settle_machine_auction', listed.state, {
      listingId: listing.id,
      relistFeeCents: 1,
    });
    expect(dataOf(failed)['sold']).toBe(false);
    // The failed sale is the fee authority: the forged caller fee is echoed,
    // and the published fee is what actually posts.
    expect(dataOf(failed)['ignoredArgs']).toContain('relistFeeCents');
    expect(dataOf(failed)['relistFeeCents']).toBe(AUCTION_RELIST_COST_CENTS);
    expect(dataOf(failed)['relistCostCents']).toBe(AUCTION_RELIST_COST_CENTS);
    expect(accountBalanceCents(failed.state.ledger, 'cash')).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    const relisted = invoke('relist_machine_auction', failed.state, {
      listingId: listing.id,
      relistFeeCents: 1,
    });
    expect(relisted.code).toBe('OK');
    // Relisting never charges the fee again, forged or not.
    expect(dataOf(relisted)['relistFeeCents']).toBe(0);
    expect(dataOf(relisted)['relistCostCents']).toBe(AUCTION_RELIST_COST_CENTS);
    expect(dataOf(relisted)['ignoredArgs']).toContain('relistFeeCents');
    expect(accountBalanceCents(relisted.state.ledger, 'cash')).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
  });
});
