/** Contract/market fixes: elevator settlement ticket authority and spot-delivery gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  elevatorSettlementTicketId,
  type SettlementTicket,
  settlementCashReconciliation,
} from '../../src/farmbench/engine/elevator.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#contractmarket-fixes-settlement-ticket]]
const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'contractmarket-settlement' };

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

/** Farm with one graded grain lot in the named storage location. */
function withLot(
  id: string,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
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
        ...overrides,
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

describe('EB-02 settlement ticket is reconciled, persisted and replay-guarded', () => {
  test('posted cash equals the ticket net and the receipt is one persisted row', () => {
    const state = withLot('L-CM-SETTLE');
    const result = invoke('settle_elevator', state, {
      lotId: 'L-CM-SETTLE',
    });
    expect(result.code).toBe('OK');
    const delta = cashDelta(state, result.state);
    const ticket = dataOf(result)['settlementTicket'] as SettlementTicket;
    expect(delta).toBe(ticket.netCents);
    expect(settlementCashReconciliation(ticket, delta).reconciled).toBe(true);

    const ticketId = dataOf(result)['ticketId'] as string;
    expect(ticketId).toBe(
      elevatorSettlementTicketId({
        lotId: 'L-CM-SETTLE',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        workOrderId: 'L-CM-SETTLE',
      }),
    );
    expect(result.state.elevator?.settlements).toEqual([
      expect.objectContaining({
        ticketId,
        lotId: 'L-CM-SETTLE',
        netCents: delta,
      }),
    ]);
    assertStateInvariants(result.state);
  });

  test('replaying the real ticket id credits nothing and keeps state unchanged', () => {
    const state = withLot('L-CM-REPLAY');
    const first = invoke('settle_elevator', state, {
      lotId: 'L-CM-REPLAY',
    });
    expect(first.code).toBe('OK');
    const ticketId = dataOf(first)['ticketId'] as string;
    const replay = invoke('settle_elevator', first.state, {
      ticketId,
    });
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(replay.state).toBe(first.state);
    expect(cashDelta(first.state, replay.state)).toBe(0);
  });

  test('a fabricated ticket id and a different lot cannot post cash', () => {
    const state = withLot('L-CM-FAB');
    const fabricated = invoke('settle_elevator', state, {
      ticketId: 'SETTLE-FORGED-0-1-L-CM-FAB',
    });
    expect(fabricated.code).toBe('UNKNOWN_LOT');
    expect(cashDelta(state, fabricated.state)).toBe(0);

    const otherLot = withLot('L-CM-OTHER');
    const replay = invoke('settle_elevator', otherLot, {
      ticketId: elevatorSettlementTicketId({
        lotId: 'L-CM-FAB',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        workOrderId: 'L-CM-FAB',
      }),
    });
    expect(replay.code).toBe('UNKNOWN_LOT');
    expect(cashDelta(otherLot, replay.state)).toBe(0);
  });

  test('the reconciliation helper fails closed on any variance', () => {
    const ticket = {
      lines: [{ label: 'gross', amountCents: 100 }],
      grossCents: 100,
      deductionsCents: 0,
      netCents: 100,
    };
    expect(settlementCashReconciliation(ticket, 100)).toEqual({
      reconciled: true,
      varianceCents: 0,
    });
    expect(settlementCashReconciliation(ticket, 99)).toEqual({
      reconciled: false,
      varianceCents: -1,
    });
  });
});

describe('EB-01 severe-moisture gate is shared by every spot delivery outlet', () => {
  test('a 24% lot is refused at both outlets without cash or inventory change', () => {
    const wet = { moisturePct: 24 };
    const elevatorState = withLot('L-CM-WET', wet);
    const settled = invoke('settle_elevator', elevatorState, {
      lotId: 'L-CM-WET',
    });
    expect(settled.code).toBe('ELEVATOR_REJECTED');
    expect(dataOf(settled)).toMatchObject({
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 15,
    });
    expect(cashDelta(elevatorState, settled.state)).toBe(0);
    expect(
      settled.state.inventory.find((lot) => lot.id === 'L-CM-WET')?.quantity,
    ).toBe(100);

    const clean = withLot('L-CM-CLEAN', { moisturePct: 13 });
    const accepted = invoke('settle_elevator', clean, {
      lotId: 'L-CM-CLEAN',
    });
    expect(accepted.code).toBe('OK');
    expect(cashDelta(clean, accepted.state)).toBe(
      (dataOf(accepted)['settlementTicket'] as { netCents: number }).netCents,
    );
  });
});

describe('EB-07 an unhauled lot discloses the activation step', () => {
  test('NOT_AT_ELEVATOR names haul_load and the next scheduler step', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-CM-UNHAULED',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
        },
      ],
    };
    const result = invoke('settle_elevator', state, {
      lotId: 'L-CM-UNHAULED',
    });
    expect(result.code).toBe('NOT_AT_ELEVATOR');
    expect(dataOf(result)).toMatchObject({
      enablingTool: 'haul_load',
      nextTool: 'activate_work_order',
    });
    expect(cashDelta(state, result.state)).toBe(0);
  });
});

describe('ENV-013 one authoritative settlement grade across sale paths', () => {
  test('a smoke-damaged lot keeps its grade and dock at both sale outlets', () => {
    const smoke = { grade: 'smoke_damaged', donRiskPct: 60 };
    const spot = invoke('sell_spot', withLot('L-CM-SMOKE-SPOT', smoke), {
      crop: 'corn',
      lotId: 'L-CM-SMOKE-SPOT',
      quantity: 100,
    });
    const elevator = invoke(
      'settle_elevator',
      withLot('L-CM-SMOKE-ELEV', smoke),
      {
        lotId: 'L-CM-SMOKE-ELEV',
      },
    );
    expect(spot.code).toBe('OK');
    expect(elevator.code).toBe('OK');
    expect(dataOf(spot)['grade']).toBe('smoke_damaged');
    expect(dataOf(elevator)['grade']).toBe('smoke_damaged');
    expect(dataOf(spot)['mycotoxinSuspect']).toBe(true);
  });

  test('a warm wet lot is docked once to sample at both sale outlets', () => {
    const warmWet = {
      moisturePct: 20,
      grainTemperatureC: 20,
      wetHoldingHours: 60,
    };
    const spot = invoke('sell_spot', withLot('L-CM-WARM-SPOT', warmWet), {
      crop: 'corn',
      lotId: 'L-CM-WARM-SPOT',
      quantity: 100,
    });
    const elevator = invoke(
      'settle_elevator',
      withLot('L-CM-WARM-ELEV', warmWet),
      {
        lotId: 'L-CM-WARM-ELEV',
      },
    );
    expect(spot.code).toBe('OK');
    expect(elevator.code).toBe('OK');
    expect(dataOf(spot)['grade']).toBe('sample');
    expect(dataOf(elevator)['grade']).toBe('sample');
    expect(dataOf(spot)['mycotoxinSuspect']).toBe(true);
  });
});
