import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  borrowingBaseFromState,
  eligibleCollateralFromState,
  lienSaleGuard,
  pledgedSaleAllowed,
  recordWarehouseReceipt,
  warehouseReceiptKey,
} from '../src/farmbench/engine/lender.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { financeCreditToolEntries } from '../src/farmbench/tools/registry/finance-credit.ts';
import { logisticsToolEntries } from '../src/farmbench/tools/registry/logistics.ts';
import { sellSpotToolEntries } from '../src/farmbench/tools/registry/markets-tool-sell-spot.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#collateral-receipt]]
const { elevatorSettlementTicketId, persistElevatorSettlement } = await import(
  '../src/farmbench/engine/elevator.ts'
);

const catalog = await loadCatalogBundle();
const SEED = 'collateral-receipt';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invokeEntry(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function cornLot(): FarmState['inventory'][number] {
  return {
    id: 'L-CORN-RECEIPT',
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 46_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
  };
}

describe('state-bound warehouse receipts', () => {
  test('collateral value comes only from receipted lots', () => {
    const state = baseState();
    const lot = state.inventory[0];
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    expect(eligibleCollateralFromState(state).grainWithReceiptsCents).toBe(0);
    const filed = recordWarehouseReceipt(state, lot.id);
    expect(filed.programsState?.applications).toContain(
      warehouseReceiptKey(lot.id),
    );
    expect(eligibleCollateralFromState(filed).grainWithReceiptsCents).toBe(
      lot.valueCents,
    );
    expect(borrowingBaseFromState(filed)).toBeGreaterThan(
      borrowingBaseFromState(state),
    );
    expect(recordWarehouseReceipt(filed, lot.id)).toBe(filed);
  });

  test('a caller-declared receipt value is not authority', () => {
    const state = baseState();
    const lot = state.inventory[0];
    if (lot === undefined) return;
    const filed = invokeEntry(
      financeCreditToolEntries,
      'record_warehouse_receipt',
      state,
      {
        lotId: lot.id,
        valueCents: 999_999_999,
        grainWithReceiptsCents: 999_999_999,
      },
    );
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['valueCents']).toBe(lot.valueCents);
    expect(
      eligibleCollateralFromState(filed.state).grainWithReceiptsCents,
    ).toBe(lot.valueCents);
  });
});

describe('pledged sale checks', () => {
  test('the guard names pay_off_lien without changing the legacy check', () => {
    expect(pledgedSaleAllowed(true, false)).toEqual({
      allowed: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      reason: 'lender is co-payee on pledged proceeds',
    });
    expect(lienSaleGuard([], 'L-1').allowed).toBe(true);
    expect(lienSaleGuard([], 'L-1').enablingTool).toBeUndefined();
    expect(lienSaleGuard(['collateral_pledge:L-1'], 'L-1')).toEqual({
      allowed: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      reason: 'lender is co-payee on pledged proceeds',
      enablingTool: 'pay_off_lien',
    });
  });

  test('spot sales resolve the persisted lot id before the lien gate', () => {
    const state = baseState();
    const lot = cornLot();
    const pledged: FarmState = {
      ...state,
      inventory: [...state.inventory, lot],
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: {},
      },
    };
    const blocked = invokeEntry(sellSpotToolEntries, 'sell_spot', pledged, {
      crop: 'corn',
      quantity: 1,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(dataOf(blocked)).toMatchObject({
      lotId: lot.id,
      enablingTool: 'pay_off_lien',
    });
    expect(blocked.state).toBe(pledged);
  });

  test('elevator settlement reports the same enabling tool', () => {
    const state = baseState();
    const lot = cornLot();
    const pledged: FarmState = {
      ...state,
      inventory: [...state.inventory, lot],
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: {},
      },
    };
    const blocked = invokeEntry(
      logisticsToolEntries,
      'settle_elevator',
      pledged,
      { lotId: lot.id },
    );
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(dataOf(blocked)).toMatchObject({
      lotId: lot.id,
      enablingTool: 'pay_off_lien',
    });
  });
});

describe('persisted settlement receipts', () => {
  test('a derived ticket id is replayed once and caller ids cannot forge it', () => {
    const state = baseState();
    const ticketId = elevatorSettlementTicketId({
      lotId: 'L-001',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      workOrderId: 'L-001',
    });
    const record = {
      ticketId,
      lotId: 'L-001',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      netCents: 1_000,
    };
    const first = persistElevatorSettlement(state, record);
    expect(first.replayed).toBe(false);
    expect(first.state.elevator?.settlements).toEqual([record]);
    const replayed = persistElevatorSettlement(first.state, {
      ...record,
      netCents: 9_999,
    });
    expect(replayed.replayed).toBe(true);
    expect(replayed.state).toBe(first.state);

    const settled: FarmState = {
      ...state,
      elevator: { tickets: 1, settlements: [record] },
    };
    for (const supplied of [ticketId, 'FORGED-TICKET']) {
      const result = invokeEntry(
        logisticsToolEntries,
        'settle_elevator',
        settled,
        { lotId: 'L-001', ticketId: supplied },
      );
      expect(result.code).toBe('ALREADY_SETTLED');
      expect(dataOf(result)['ticketId']).toBe(ticketId);
      expect(result.state).toBe(settled);
    }
  });
});

describe('lender observation slice', () => {
  test('pledged lots, receipt value, advance and payoff are published', () => {
    const state = baseState();
    expect(buildObservation(state).lender).toBeUndefined();
    const lot = state.inventory[0];
    if (lot === undefined) return;
    const lenderState: FarmState = {
      ...state,
      programsState: {
        applications: [
          warehouseReceiptKey(lot.id),
          `collateral_pledge:${lot.id}`,
          `lender_payoff:${lot.id}`,
        ],
        funds: {},
      },
    };
    const lender = buildObservation(lenderState, { seed: SEED }).lender;
    expect(lender).toMatchObject({
      pledgedCollateralIds: [lot.id],
      payoffReadyIds: [lot.id],
      pledgedLots: [
        {
          lotId: lot.id,
          valueCents: lot.valueCents,
          warehouseReceipt: true,
          payoffReady: true,
          lienReleased: false,
        },
      ],
      receiptedGrainCents: lot.valueCents,
      advanceCents: borrowingBaseFromState(lenderState),
      payoffEnablingTool: 'pay_off_lien',
    });
  });
});
