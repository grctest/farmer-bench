import { describe, expect, test } from 'bun:test';
import {
  addPlanEntry,
  canAddToPlan,
  clearPlan,
  emptyPlan,
  MAX_PLAN_CALLS,
  movePlanEntry,
  planCallCount,
  planCalls,
  planFromCalls,
  planRounds,
  removePlanEntry,
  withCallIds,
} from '../src/game/plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-plan]]
const plant = {
  actionId: 'plant',
  label: 'Plant a crop',
  calls: [{ name: 'plant_field', args: { field_id: 'F-001' } }],
};

describe('guided farm plan', () => {
  test('adds, counts, and flattens calls', () => {
    const plan = addPlanEntry(emptyPlan, plant);
    expect(planCallCount(plan)).toBe(1);
    expect(planCalls(plan)).toEqual(plant.calls);
    expect(planRounds(plan)).toBe(1);
  });

  test('removes an entry', () => {
    const plan = addPlanEntry(emptyPlan, plant);
    const id = plan.entries[0]?.id;
    expect(id).toBeDefined();
    if (id === undefined) return;
    expect(removePlanEntry(plan, id).entries).toEqual([]);
  });

  test('reorders entries', () => {
    const first = addPlanEntry(emptyPlan, plant);
    const plan = addPlanEntry(first, {
      actionId: 'feed',
      label: 'Feed a herd',
      calls: [{ name: 'manage_livestock', args: { action: 'feed' } }],
    });
    const secondId = plan.entries[1]?.id;
    expect(secondId).toBeDefined();
    if (secondId === undefined) return;
    const moved = movePlanEntry(plan, secondId, -1);
    expect(moved.entries[0]?.actionId).toBe('feed');
  });

  test('caps the batch size', () => {
    const calls = Array.from({ length: MAX_PLAN_CALLS }, () => ({
      name: 'scout_field',
      args: {},
    }));
    expect(
      canAddToPlan(emptyPlan, [...calls, { name: 'x', args: {} }]),
    ).toEqual({
      ok: false,
      reason: `A plan holds at most ${MAX_PLAN_CALLS} calls`,
    });
  });

  test('refuses work after a phase-ending call', () => {
    const plan = addPlanEntry(emptyPlan, {
      actionId: 'advance',
      label: 'Finish phase',
      calls: [{ name: 'end_phase', args: {} }],
    });
    expect(canAddToPlan(plan, plant.calls)).toEqual({
      ok: false,
      reason: 'The plan already ends the phase; run it before adding more',
    });
  });

  test('requires a phase-ending call to be last', () => {
    expect(
      canAddToPlan(emptyPlan, [
        { name: 'end_phase', args: {} },
        { name: 'scout_field', args: {} },
      ]),
    ).toEqual({ ok: false, reason: 'Phase advance must be the last call' });
  });

  test('validates a loose staging list against the same cap', () => {
    const twelve = Array.from({ length: MAX_PLAN_CALLS }, () => ({
      name: 'scout_field',
      args: {},
    }));
    expect(canAddToPlan(planFromCalls(twelve), [{ name: 'x', args: {} }])).toEqual(
      {
        ok: false,
        reason: `A plan holds at most ${MAX_PLAN_CALLS} calls`,
      },
    );
    expect(
      canAddToPlan(planFromCalls(twelve.slice(0, 11)), [
        { name: 'x', args: {} },
      ]),
    ).toEqual({ ok: true });
    expect(planCallCount(planFromCalls(twelve))).toBe(MAX_PLAN_CALLS);
  });

  test('refuses work after a phase-ending call in a staging list', () => {
    const staged = planFromCalls([{ name: 'end_phase', args: {} }]);
    expect(canAddToPlan(staged, plant.calls)).toEqual({
      ok: false,
      reason: 'The plan already ends the phase; run it before adding more',
    });
  });

  test('clears to the empty plan', () => {
    expect(clearPlan()).toEqual(emptyPlan);
  });
});

describe('call ids for idempotent retries', () => {
  const calls = [
    { name: 'plant_field', args: { field_id: 'F-001', crop: 'wheat' } },
    { name: 'water_field', args: { field_id: 'F-001' } },
  ];

  test('a retried submission reuses the same ids', () => {
    expect(withCallIds(calls, 'turn-1:plant')).toEqual(
      withCallIds(calls, 'turn-1:plant'),
    );
  });

  test('different arguments get a different id', () => {
    const first = withCallIds(calls, 'turn-1')[0]?.callId;
    const second = withCallIds(
      [{ name: 'plant_field', args: { field_id: 'F-002', crop: 'wheat' } }],
      'turn-1',
    )[0]?.callId;
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first).not.toBe(second);
  });

  test('each position is distinct even when calls are identical', () => {
    const first = calls[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    const ids = withCallIds([first, first], 'turn-1').map(
      (call) => call.callId,
    );
    expect(ids[0]).not.toBe(ids[1]);
  });

  test('a caller-supplied id is kept and the scope is bounded', () => {
    const kept = withCallIds(
      [{ name: 'x', args: {}, callId: 'mine' }],
      'turn-1',
    );
    expect(kept[0]?.callId).toBe('mine');
    const long = withCallIds(calls, 's'.repeat(400));
    expect(long[0]?.callId?.length).toBeLessThanOrEqual(256);
  });
});
