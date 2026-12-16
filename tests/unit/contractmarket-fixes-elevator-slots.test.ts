/** Contract/market fixes: contested elevator slots and cross-domain sale authority. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  advanceCompetitorArenaState,
  createCompetitorArenaState,
} from '../../src/farmbench/engine/competitor-arena.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { specialtyMarketToolEntries } from '../../src/farmbench/tools/registry/markets-specialty.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#contractmarket-fixes-elevator-slots]]
const catalog = await loadCatalogBundle();
if (catalog.competitors === undefined) {
  throw new TypeError('test catalog is missing competitors');
}
const competitors = catalog.competitors;
const context = { catalog, seed: 'contractmarket-logistics' };

/** Invokes a registered tool the way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Farm with a grain lot and a seeded competitor arena. */
function withArena(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    competitors:
      base.competitors ?? createCompetitorArenaState(competitors, context.seed),
    inventory: [
      ...base.inventory,
      {
        id: 'L-CM-SLOT',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
      },
    ],
  };
}

/** Cash delta in the ledger between two states. */
function cashDelta(before: FarmState, after: FarmState): number {
  return (
    accountBalanceCents(after.ledger, 'cash') -
    accountBalanceCents(before.ledger, 'cash')
  );
}

describe('EB-05 farm and NPC reservations share one elevator slot', () => {
  test('NPC occupancy reduces the farm allowance and a booking is visible', () => {
    const state = withArena();
    const slot = state.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(slot).toBeDefined();
    const npcBu = slot?.bookedUnits ?? 0;
    expect(npcBu).toBeGreaterThan(0);

    const booked = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
    });
    expect(booked.code).toBe('OK');
    const mirrored = booked.state.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(mirrored?.farmBookedUnits).toBe(100);
    const available =
      (mirrored?.capacityUnits ?? 0) -
      (mirrored?.bookedUnits ?? 0) -
      (mirrored?.farmBookedUnits ?? 0);
    expect(available).toBe((mirrored?.capacityUnits ?? 0) - npcBu - 100);
    expect(available).toBeLessThan(mirrored?.capacityUnits ?? 0);
    assertStateInvariants(booked.state);
  });

  test('an overbooked day returns SLOT_FULL with a next available day', () => {
    const state = withArena();
    const overbooked = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 10_000,
    });
    expect(overbooked.code).toBe('SLOT_FULL');
    expect(
      (overbooked.data as Record<string, unknown>)['npcBookedBu'],
    ).toBeGreaterThan(0);
    expect(overbooked.state).toBe(state);
  });

  test('a farm reservation survives the daily arena refresh', () => {
    const state = withArena();
    const booked = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
    });
    expect(booked.code).toBe('OK');
    const rolled: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day: 2 },
    };
    const refreshed = advanceCompetitorArenaState(rolled, competitors);
    const preserved = refreshed.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(preserved?.farmBookedUnits).toBe(100);
    expect(preserved?.bookedUnits).toBeGreaterThan(0);
    assertStateInvariants(refreshed);
  });
});

describe('MA-01 an unknown advice signal cannot drive a spot sale', () => {
  test('sell_spot rejects an unresolvable signalRef before cash moves', () => {
    const state = withArena();
    const lot = state.inventory.find(
      (candidate) => candidate.id === 'L-CM-SLOT',
    );
    const beforeQty = lot?.quantity ?? 0;
    const result = invoke('sell_spot', state, {
      crop: 'corn',
      lotId: 'L-CM-SLOT',
      quantity: 50,
      signalRef: 'SIGNAL-NOT-STORED',
    });
    expect(result.code).toBe('UNKNOWN_ID');
    expect(cashDelta(state, result.state)).toBe(0);
    expect(
      result.state.inventory.find((candidate) => candidate.id === 'L-CM-SLOT')
        ?.quantity,
    ).toBe(beforeQty);
  });
});

describe('FL-06 a pledged specialty lot cannot settle without lien release', () => {
  test('the lien sale gate blocks settlement and reports the enabling tool', async () => {
    const run = await createRun({ seed: 'contractmarket-lien' });
    const lot = run.state.inventory[0];
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    const pledged: FarmState = {
      ...run.state,
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const entry = specialtyMarketToolEntries.find(
      (candidate) => candidate.tool.name === 'settle_specialty_contract',
    );
    expect(entry).toBeDefined();
    if (entry === undefined) return;
    const blocked = entry.tool.invoke(pledged, { lotId: lot.id, quantity: 1 });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((blocked.data as Record<string, unknown>)['enablingTools']).toEqual([
      'pay_off_lien',
      'release_lien',
    ]);
  });
});
