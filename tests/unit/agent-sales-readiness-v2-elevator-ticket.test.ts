/**
 * Regression coverage for the elevator-settlement-ticket sales-readiness lens:
 * unknown destination rejection, caller price rejection, bin-mixing dockage on
 * the ticket, matrix/settle parity (grade, cracked, inspection, bin mixing),
 * observation visibility of the grain lot and its dockage flags, and the
 * grade-discount unit helper.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { haulHandlingFeeCents } from '../../src/farmbench/engine/crop-haul.ts';
import {
  binMixingDockageCents,
  buildSettlementTicket,
  elevatorSettlementCents,
  gradeDiscountTableRate,
  handlingFeeCents,
  legacyElevatorSettlementCents,
} from '../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { gradeDiscountFromPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { logisticsToolEntries } from '../../src/farmbench/tools/registry/logistics.ts';

// @lat: [[unit-engine#Engine unit tests#sales grade haircut readiness]]
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const entries = [...logisticsToolEntries];

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { state: FarmState; code: string; data: Record<string, unknown> } {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: '1' }) as {
    state: FarmState;
    code: string;
    data: Record<string, unknown>;
  };
}

function cornLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-ELEV-READY',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 2',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(...lots: FarmState['inventory'][number][]): FarmState {
  return { ...run.state, inventory: [...run.state.inventory, ...lots] };
}

describe('settle_elevator rejects unknown destinations', () => {
  test('an unknown dest is a VALIDATION_ERROR with the ranked buyers listed', () => {
    const state = stateWith(cornLot());
    const result = invoke('settle_elevator', state, {
      lotId: 'L-ELEV-READY',
      dest: 'not-a-real-buyer',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data['field']).toBe('dest');
    expect(Array.isArray(result.data['available'])).toBe(true);
    expect(result.state.finance.cashCents === state.finance.cashCents).toBe(
      true,
    );
  });

  test('a ranked destination settles', () => {
    const state = stateWith(cornLot());
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: 'L-ELEV-READY',
    });
    expect(matrix.code).toBe('OK');
    const dest = matrix.data['dest'] as string;
    const settled = invoke('settle_elevator', state, {
      lotId: 'L-ELEV-READY',
      dest,
    });
    expect(settled.code).toBe('OK');
  });
});

describe('settle_elevator rejects caller price aliases', () => {
  test('priceCentsPerBu is rejected with CALLER_PRICING_IGNORED', () => {
    const state = stateWith(cornLot());
    const result = invoke('settle_elevator', state, {
      lotId: 'L-ELEV-READY',
      priceCentsPerBu: 99_999,
    });
    expect(result.code).toBe('INVALID_SALE');
    expect(result.data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(result.data['ignoredArgs']).toEqual(['priceCentsPerBu']);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(result.state.inventory).toBe(state.inventory);
  });

  test('basis and premium aliases are rejected too', () => {
    const state = stateWith(cornLot());
    const result = invoke('settle_elevator', state, {
      lotId: 'L-ELEV-READY',
      basisCentsPerBu: 50,
      premiumCentsPerBu: 25,
    });
    expect(result.code).toBe('INVALID_SALE');
    expect(result.data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(result.data['ignoredArgs']).toContain('basisCentsPerBu');
    expect(result.data['ignoredArgs']).toContain('premiumCentsPerBu');
  });
});

describe('get_elevator_matrix previews the same ticket settle_elevator pays', () => {
  test('graded cracked lot with a seeded inspection reveal reconciles', () => {
    const lot = cornLot({
      id: 'L-PROBE-I14',
      grade: 'US No. 1',
      moisturePct: 16,
      wetHoldingHours: 100,
      harvestReport: { crackedGrainPct: 0.2 },
    });
    const state = stateWith(lot);
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: lot.id,
    });
    expect(matrix.code).toBe('OK');
    const settled = invoke('settle_elevator', state, {
      lotId: lot.id,
      dest: matrix.data['dest'] as string,
    });
    expect(settled.code).toBe('OK');
    expect(matrix.data['settlementCents']).toBe(
      settled.data['settlementCents'],
    );
    expect(matrix.data['grade']).toBe(settled.data['grade']);
  });

  test('a co-located moisture spread downgrades and docks both paths', () => {
    const state = stateWith(
      cornLot({ id: 'L-MIX-A', grade: 'US No. 1', originStructureId: 'BIN-X' }),
      cornLot({
        id: 'L-MIX-B',
        grade: 'US No. 1',
        moisturePct: 24,
        originStructureId: 'BIN-X',
      }),
    );
    const controlState = stateWith(cornLot({ id: 'L-MIX-C' }));
    const controlMatrix = invoke('get_elevator_matrix', controlState, {
      lotId: 'L-MIX-C',
    });
    const control = invoke('settle_elevator', controlState, {
      lotId: 'L-MIX-C',
      dest: controlMatrix.data['dest'] as string,
    });
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: 'L-MIX-A',
    });
    expect(matrix.code).toBe('OK');
    const mixed = invoke('settle_elevator', state, {
      lotId: 'L-MIX-A',
      dest: matrix.data['dest'] as string,
    });
    expect(mixed.code).toBe('OK');
    expect(mixed.data['moistureSpreadPts']).toBe(10);
    expect(mixed.data['grade']).toBe('sample');
    const lines = mixed.data['ticketLines'] as {
      label: string;
      amountCents: number;
    }[];
    const mixingLine = lines.find(
      (line) => line.label === 'bin_mixing_dockage',
    );
    expect(mixingLine?.amountCents).toBeLessThan(0);
    expect(mixed.data['mixingDockageCents']).toBe(
      binMixingDockageCents(
        mixed.data['paidQuantity'] as number,
        mixed.data['priceCentsPerUnit'] as number,
        10,
      ),
    );
    expect(mixed.data['settlementCents']).toBeLessThan(
      control.data['settlementCents'] as number,
    );
    expect(matrix.data['settlementCents']).toBe(mixed.data['settlementCents']);
  });
  test('the documented crop aliases are accepted by the matrix schema', () => {
    const entry = entries.find(
      (candidate) => candidate.tool.name === 'get_elevator_matrix',
    );
    const props = entry?.tool.inputSchema?.['properties'] as
      | Record<string, unknown>
      | undefined;
    for (const alias of ['cropId', 'crop_id', 'productId', 'quantity_bu']) {
      expect(props?.[alias]).toBeDefined();
    }
    const state = stateWith();
    const byAlias = invoke('get_elevator_matrix', state, {
      cropId: 'corn',
      quantity_bu: 500,
    });
    expect(byAlias.code).toBe('OK');
    expect(byAlias.data['quantityBu']).toBe(500);
  });

  test('a booked destination keeps its premium after its capacity fills', () => {
    const base = run.state;
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        cornLot({
          id: 'L-COOP-BOOKED',
          quantity: 2_000,
          buyerId: 'coop_contract',
          storageStructureId: 'elevator',
        }),
      ],
      scheduled: [
        ...base.scheduled,
        {
          id: 'DELIVERY-FILL-COOP',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: 'coop_contract',
          quantity: 6_000,
          unit: 'bu',
        },
      ],
    };
    const result = invoke('settle_elevator', state, {
      lotId: 'L-COOP-BOOKED',
    });
    expect(result.code).toBe('OK');
    expect(result.data['dest']).toBe('coop_contract');
    expect(result.data['premiumCentsPerBu'] as number).toBeGreaterThan(0);
  });
});

describe('grade discount and settlement helpers keep their units', () => {
  test('the table helper returns a rate; the price helper returns cents', () => {
    expect(gradeDiscountTableRate('US No. 2')).toBe(0.02);
    expect(gradeDiscountFromPriceCents('US No. 2', 460, 1_000)).toBe(9_000);
  });

  test('elevatorSettlementCents matches the ticket; the legacy form drifts', () => {
    const input = {
      quantityBu: 1_000,
      priceCentsPerBu: 460,
      shrinkQuantityBu: 13.5,
      dryingFeeCents: 6_000,
      gradeDiscountCents: 9_076,
    };
    const ticket = buildSettlementTicket(input);
    expect(elevatorSettlementCents(input)).toBe(ticket.netCents);
    expect(legacyElevatorSettlementCents(1_000, 460, 9_076, 6_000)).not.toBe(
      ticket.netCents,
    );
  });

  test('the haul handling fee is the shared engine helper', () => {
    expect(haulHandlingFeeCents(800)).toBe(handlingFeeCents(800));
  });
});
