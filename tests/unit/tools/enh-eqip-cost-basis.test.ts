/** EQIP cost share must price recorded practice cost, not the per-acre cap. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { eqipCoverCropRateCentsPerAcre } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { programPracticeCostKey } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-eqip-cost-basis]]
const catalog = await loadCatalogBundle();
const PRACTICE = 'cover_crop';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, {
    seed: 'enh-eqip-cost-basis',
    catalog,
  }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function baseState(
  applications: readonly string[] = [],
  workOrders: readonly WorkOrderState[] = [],
): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    workOrders,
    programsState: { applications: [...applications], funds: {} },
  };
}

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  return field;
}

function completedPlantOrder(fieldId: string): WorkOrderState {
  const order = createWorkOrder({
    id: 'WO-EQIP-COST-1',
    operation: 'plant',
    fieldId,
    acres: 1,
    plan: {
      passes: 1,
      distanceKm: 1,
      fieldEfficiency: 1,
      areaRateHaH: 1,
      areaRateAcH: 1,
      timeHours: 1,
    },
    createdTick: 0,
  });
  return { ...order, status: 'complete', progressPct: 100 };
}

function preapproved(state: FarmState): FarmState {
  const field = firstField(state);
  // Preapproval must precede practice work, so record it before re-attaching
  // the completed work orders the test state carries.
  const { workOrders, ...withoutWork } = state;
  const result = invoke(
    'apply_eqip_preapproval',
    { ...withoutWork, workOrders: [] },
    {
      fieldId: field.id,
      practice: PRACTICE,
    },
  );
  expect(result.code).toBe('OK');
  return { ...result.state, workOrders };
}

describe('EQIP cost basis', () => {
  test('a recorded practice cost is shared at 50%', () => {
    const seedState = baseState();
    const field = firstField(seedState);
    const recordedCostCents = Math.round(field.acres * 1_000);
    const state = preapproved(
      baseState(
        [
          programPracticeCostKey(
            'eqip',
            seedState.clock.yearIndex,
            `${field.id}:${PRACTICE}`,
            recordedCostCents,
          ),
        ],
        [completedPlantOrder(field.id)],
      ),
    );
    const paid = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');
    const data = dataOf(paid);
    expect(data['stateBoundCostCents']).toBe(recordedCostCents);
    expect(data['costBasis']).toBe('state_bound_practice_cost');
    expect(data['costBasisIsFallback']).toBe(false);
    expect(data['paymentCents']).toBe(Math.round(recordedCostCents * 0.5));
    expect(data['paymentCents']).not.toBe(
      Math.round(field.acres * eqipCoverCropRateCentsPerAcre() * 0.5),
    );
  });

  test('booked work-order expenses are a recorded cost', () => {
    const seedState = baseState();
    const field = firstField(seedState);
    const order = completedPlantOrder(field.id);
    const bookedCostCents = Math.round(field.acres * 500);
    const ledger = postLedgerEntry(
      seedState.ledger,
      seedState.clock,
      `Crop seed use cover_mix (work order ${order.id})`,
      [
        { accountId: 'seed', direction: 'debit', amountCents: bookedCostCents },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: bookedCostCents,
        },
      ],
    );
    const state = preapproved({ ...baseState([], [order]), ledger });
    const paid = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');
    const data = dataOf(paid);
    expect(data['costBasis']).toBe('work_order_cost');
    expect(data['costBasisIsFallback']).toBe(false);
    expect(data['paymentCents']).toBe(Math.round(bookedCostCents * 0.5));
  });

  test('no recorded cost falls back to the calibrated band and is flagged', () => {
    const seedState = baseState();
    const field = firstField(seedState);
    const state = preapproved(baseState([], [completedPlantOrder(field.id)]));
    const paid = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');
    const rate = eqipCoverCropRateCentsPerAcre();
    const expectedPaymentCents = Math.round(
      Math.min(field.acres * rate * 0.5, field.acres * rate),
    );
    const data = dataOf(paid);
    expect(data['paymentCents']).toBe(expectedPaymentCents);
    expect(data['costBasis']).toBe('calibrated_per_acre_fallback');
    expect(data['costBasisIsFallback']).toBe(true);
    expect(data['stateBoundCostCents']).toBeUndefined();
    expect(typeof data['costBasisNote']).toBe('string');
    expect(data['paymentBasis']).toContain('fallback');
  });
});
