/** EQIP claims must bind to a field, a practice, a preapproval and real work. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { eqipCoverCropRateCentsPerAcre } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-eqip-binding]]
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
    seed: 'enh-eqip-binding',
    catalog,
  }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function baseState(workOrders: readonly WorkOrderState[] = []): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    workOrders,
    programsState: { applications: [], funds: {} },
  };
}

function completedPlantOrder(fieldId: string): WorkOrderState {
  const order = createWorkOrder({
    id: 'WO-EQIP-1',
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
  const completed: WorkOrderState = {
    ...order,
    status: 'complete',
    progressPct: 100,
  };
  return completed;
}

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  return field;
}

describe('EQIP field/practice binding', () => {
  test('a bound, evidenced practice pays once', () => {
    const state = baseState();
    const field = firstField(state);
    const preapproval = invoke('apply_eqip_preapproval', state, {
      fieldId: field.id,
      practice: PRACTICE,
    });
    expect(preapproval.code).toBe('OK');
    expect(dataOf(preapproval)['fieldId']).toBe(field.id);
    expect(dataOf(preapproval)['practice']).toBe(PRACTICE);

    const worked: FarmState = {
      ...preapproval.state,
      workOrders: [completedPlantOrder(field.id)],
    };
    const cashBefore = worked.finance.cashCents;
    const scheduledBefore = worked.scheduled.length;
    const paid = invoke('apply_grant', worked, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');
    const eligibleCostCents = Math.round(
      field.acres * eqipCoverCropRateCentsPerAcre(),
    );
    const expectedPaymentCents = Math.round(
      Math.min(
        eligibleCostCents * 0.5,
        field.acres * eqipCoverCropRateCentsPerAcre(),
      ),
    );
    expect(dataOf(paid)['paymentCents']).toBe(expectedPaymentCents);
    expect(dataOf(paid)['fieldId']).toBe(field.id);
    expect(dataOf(paid)['practice']).toBe(PRACTICE);
    expect(paid.state.scheduled.length).toBe(scheduledBefore + 1);
    expect(paid.state.finance.cashCents).toBe(cashBefore);
    expect(paid.state.programsState?.funds).toMatchObject({
      eqip: expect.any(Number),
    });

    const duplicate = invoke('apply_grant', paid.state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(duplicate.code).toBe('ALREADY_APPLIED');
    expect(duplicate.state).toBe(paid.state);
    expect(duplicate.state.scheduled.length).toBe(scheduledBefore + 1);
    expect(duplicate.state.finance.cashCents).toBe(cashBefore);
  });

  test('an unbound claim is refused with a reason and enabling tool', () => {
    const state = baseState();
    const field = firstField(state);
    const before = {
      cash: state.finance.cashCents,
      scheduled: state.scheduled.length,
      ledger: state.ledger,
    };
    const result = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: 10,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = dataOf(result);
    expect(typeof data['reason']).toBe('string');
    expect(data['enablingTool']).toBe('apply_eqip_preapproval');
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(before.cash);
    expect(result.state.scheduled.length).toBe(before.scheduled);
    expect(result.state.ledger).toBe(before.ledger);
  });

  test('a claim with no completed practice work on the field is refused', () => {
    const state = baseState();
    const field = firstField(state);
    const preapproval = invoke('apply_eqip_preapproval', state, {
      fieldId: field.id,
      practice: PRACTICE,
    });
    expect(preapproval.code).toBe('OK');
    const result = invoke('apply_grant', preapproval.state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: 10,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['enablingTool']).toBe('start_work_order');
    expect(result.state).toBe(preapproval.state);
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('completed work without preapproval is practice before approval', () => {
    const base = baseState();
    const field = firstField(base);
    const state: FarmState = {
      ...base,
      workOrders: [completedPlantOrder(field.id)],
    };
    const result = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: Math.min(10, field.acres),
    });
    expect(result.code).toBe('PRACTICE_BEFORE_APPROVAL');
    expect(dataOf(result)['enablingTool']).toBe('apply_eqip_preapproval');
    expect(result.state).toBe(state);
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('acres beyond the field are refused before any payment', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('apply_grant', state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres + 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['reason']).toBe('acres exceed field size');
    expect(result.state).toBe(state);
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });
});
