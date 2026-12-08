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
  planRounds,
  removePlanEntry,
} from '../src/game/plan.ts';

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

  test('clears to the empty plan', () => {
    expect(clearPlan()).toEqual(emptyPlan);
  });
});
