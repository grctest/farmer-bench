/**
 * LCF-04: a foreman may delegate only to its own standing reports; the owner
 * is exempt. The relationship check precedes the operation allowlist and spend
 * checks, so an out-of-tree hand never inherits a foreman's authority.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#p1-labor-review]]
const catalog = await loadCatalogBundle();

function worker(id: string, role: 'foreman' | 'hand') {
  return {
    id,
    role,
    skill: 0.8,
    hourlyWageCents: 2_500,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
}

function scopedState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const order = {
    id: 'WO-LCF-04',
    operation: 'till' as const,
    fieldId: field.id,
    acres: Math.min(10, field.acres),
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: base.clock.ticks,
    dueDay: null,
    status: 'queued' as const,
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: null,
    lastProgressTick: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
  return {
    ...base,
    labour: {
      ...(base.labour ?? { workers: [], wagesPayableCents: 0 }),
      workers: [
        worker('W-002', 'foreman'),
        worker('W-003', 'foreman'),
        worker('W-005', 'hand'),
        worker('W-006', 'hand'),
      ],
    },
    workerSeams: [
      { workerId: 'W-005', managerId: 'W-002' },
      { workerId: 'W-006', managerId: 'W-003' },
    ],
    workOrders: [
      ...base.workOrders,
      order as (typeof base.workOrders)[number],
    ],
  };
}

describe('LCF-04 foreman delegation scope', () => {
  test('a foreman may delegate to its own report', () => {
    const result = delegateWorkOrder(
      scopedState(),
      'WO-LCF-04',
      'W-005',
      'W-002',
    );
    expect(result.ok || result.code !== 'NOT_TASK_MANAGER').toBe(true);
  });

  test("another foreman's hand is refused with no state change", () => {
    const state = scopedState();
    const before = JSON.stringify({
      order: state.workOrders.find((order) => order.id === 'WO-LCF-04'),
      seams: state.workerSeams,
    });
    const result = delegateWorkOrder(state, 'WO-LCF-04', 'W-006', 'W-002');
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('unexpected success');
    expect(result.code).toBe('NOT_TASK_MANAGER');
    // The refusal is a pure verdict: the caller's state is untouched.
    expect(
      JSON.stringify({
        order: state.workOrders.find((order) => order.id === 'WO-LCF-04'),
        seams: state.workerSeams,
      }),
    ).toBe(before);
  });

  test('the owner is exempt from the squad relationship', () => {
    const result = delegateWorkOrder(
      scopedState(),
      'WO-LCF-04',
      'W-006',
      'W-owner',
    );
    expect(result.ok || result.code !== 'NOT_TASK_MANAGER').toBe(true);
  });
});
