/** Emergency micro-loan distress gating and custom-work settlement idempotency. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { EMERGENCY_MICRO_LOAN_PREFIX } from '../../../src/farmbench/engine/credit.ts';
import { customWorkCompletionKey } from '../../../src/farmbench/engine/finance.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-finance-integrity]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function completedHarvestOrder(id: string, machineId: string): WorkOrderState {
  const created = createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: 'F-001',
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
    machineId,
  });
  return {
    ...created,
    status: 'complete',
    progressPct: 100,
    lastProgressHours: 2,
  };
}

/** Starting state with one posted offer and the supplied completed orders. */
function customWorkState(orders: readonly WorkOrderState[]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    workOrders: orders,
    programsState: {
      applications: ['custom_offer:OFF-HARVEST:1000:2:0'],
      funds: {},
    },
  };
}

describe('emergency micro-loan distress gate', () => {
  test('a distressed farm draws the loan and the reason is reported', () => {
    const base = buildStartingState(catalog);
    const distressed: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: -1_000 },
    };
    const result = requireTool('request_emergency_micro').invoke(distressed, {
      amountCents: 100_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['distressReason']).toBe('NEGATIVE_CASH');
    expect(data['drawnCents']).toBe(100_000);
    const loans = result.state.finance.termLoans ?? [];
    expect(loans).toHaveLength(1);
    expect(loans[0]?.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)).toBe(true);
  });

  test('a solvent farm is refused with NO_DISTRESS and no loan', () => {
    const base = buildStartingState(catalog);
    const result = requireTool('request_emergency_micro').invoke(base, {
      amountCents: 100_000,
    });
    expect(result.code).toBe('NOT_ELIGIBLE');
    const data = result.data as Record<string, unknown>;
    expect(data['reason']).toBe('NO_DISTRESS');
    expect(data['enablingTool']).toBe('get_insolvency_status');
    expect(result.state).toBe(base);
    expect(result.state.finance.termLoans ?? []).toHaveLength(0);
  });
});

describe('custom-work settlement idempotency', () => {
  test('a completed harvest order settles once, not once per day', () => {
    const tool = requireTool('record_ancillary_income');
    const state = customWorkState([
      completedHarvestOrder('WO-HARVEST-1', 'M-HARVESTER'),
    ]);
    const cashBefore = state.finance.cashCents;

    const first = tool.invoke(state, { offerId: 'OFF-HARVEST' });
    expect(first.code).toBe('OK');
    const firstData = first.data as Record<string, unknown>;
    expect(firstData['recordedCents']).toBe(2000);
    // Cash moves by the engine-costed margin: 2000 revenue minus 2 x 900
    // published per-unit cost.
    expect(first.state.finance.cashCents).toBe(cashBefore + 200);
    expect(
      first.state.programsState?.funds?.[
        customWorkCompletionKey('WO-HARVEST-1:M-HARVESTER')
      ],
    ).toBeGreaterThan(0);

    const nextDay: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: first.state.clock.day + 1 },
    };
    const second = tool.invoke(nextDay, { offerId: 'OFF-HARVEST' });
    expect(second.code).toBe('ALREADY_SETTLED');
    expect(second.state).toBe(nextDay);
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });

  test('two distinct completed orders both settle with their own marker', () => {
    const tool = requireTool('record_ancillary_income');
    const state = customWorkState([
      completedHarvestOrder('WO-HARVEST-A', 'M-HARVESTER'),
      completedHarvestOrder('WO-HARVEST-B', 'M-HARVESTER'),
    ]);
    const cashBefore = state.finance.cashCents;

    const first = tool.invoke(state, {
      offerId: 'OFF-HARVEST',
      workOrderId: 'WO-HARVEST-A',
    });
    expect(first.code).toBe('OK');
    const second = tool.invoke(first.state, {
      offerId: 'OFF-HARVEST',
      workOrderId: 'WO-HARVEST-B',
    });
    expect(second.code).toBe('OK');
    // Two engine-costed 2000-cent jobs settle 400 cents of margin in total.
    expect(second.state.finance.cashCents).toBe(cashBefore + 400);
    const funds = second.state.programsState?.funds ?? {};
    expect(
      funds[customWorkCompletionKey('WO-HARVEST-A:M-HARVESTER')],
    ).toBeGreaterThan(0);
    expect(
      funds[customWorkCompletionKey('WO-HARVEST-B:M-HARVESTER')],
    ).toBeGreaterThan(0);
  });

  test('invalid client still reports UNKNOWN_NEIGHBOUR after settlement', () => {
    const tool = requireTool('record_ancillary_income');
    const state = customWorkState([
      completedHarvestOrder('WO-HARVEST-1', 'M-HARVESTER'),
    ]);
    const settled = tool.invoke(state, { offerId: 'OFF-HARVEST' });
    expect(settled.code).toBe('OK');
    const cashAfter = settled.state.finance.cashCents;

    const nextDay: FarmState = {
      ...settled.state,
      clock: { ...settled.state.clock, day: settled.state.clock.day + 1 },
    };
    const invalid = tool.invoke(nextDay, {
      offerId: 'OFF-HARVEST',
      daysLate: 2,
      clientId: 'not-a-neighbour',
    });
    expect(invalid.code).toBe('UNKNOWN_NEIGHBOUR');
    expect(invalid.state).toBe(nextDay);
    expect(invalid.state.finance.cashCents).toBe(cashAfter);
  });
});
