import type { BatchCall } from '@/api/types.ts';

export interface PlanEntry {
  readonly id: string;
  readonly actionId: string;
  readonly label: string;
  readonly calls: readonly BatchCall[];
}

export interface GamePlan {
  readonly entries: readonly PlanEntry[];
}

export const MAX_PLAN_CALLS = 12;

export const emptyPlan: GamePlan = { entries: [] };

export function planCallCount(plan: GamePlan): number {
  return plan.entries.reduce((total, entry) => total + entry.calls.length, 0);
}

export function planCalls(plan: GamePlan): BatchCall[] {
  return plan.entries.flatMap((entry) => [...entry.calls]);
}

function endsPhase(call: BatchCall): boolean {
  return call.name === 'end_phase' || call.name === 'end_day';
}

export function canAddToPlan(
  plan: GamePlan,
  calls: readonly BatchCall[],
): { readonly ok: boolean; readonly reason?: string } {
  if (calls.length === 0) return { ok: false, reason: 'Nothing to add' };
  if (planCallCount(plan) + calls.length > MAX_PLAN_CALLS) {
    return {
      ok: false,
      reason: `A plan holds at most ${MAX_PLAN_CALLS} calls`,
    };
  }
  if (plan.entries.some((entry) => entry.calls.some(endsPhase))) {
    return {
      ok: false,
      reason: 'The plan already ends the phase; run it before adding more',
    };
  }
  const terminal = calls.findIndex(endsPhase);
  if (terminal !== -1 && terminal !== calls.length - 1) {
    return { ok: false, reason: 'Phase advance must be the last call' };
  }
  return { ok: true };
}

export function addPlanEntry(
  plan: GamePlan,
  entry: Omit<PlanEntry, 'id'>,
): GamePlan {
  const check = canAddToPlan(plan, entry.calls);
  if (!check.ok) throw new RangeError(check.reason ?? 'Cannot add to plan');
  return {
    entries: [
      ...plan.entries,
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      },
    ],
  };
}

export function removePlanEntry(plan: GamePlan, id: string): GamePlan {
  return { entries: plan.entries.filter((entry) => entry.id !== id) };
}

export function movePlanEntry(
  plan: GamePlan,
  id: string,
  direction: -1 | 1,
): GamePlan {
  const index = plan.entries.findIndex((entry) => entry.id === id);
  if (index < 0) return plan;
  const target = index + direction;
  if (target < 0 || target >= plan.entries.length) return plan;
  const entries = [...plan.entries];
  const current = entries[index];
  const other = entries[target];
  if (current === undefined || other === undefined) return plan;
  entries[index] = other;
  entries[target] = current;
  return { entries };
}

export function clearPlan(): GamePlan {
  return emptyPlan;
}

/** One submitted plan is one dispatcher round, regardless of call count. */
export function planRounds(plan: GamePlan): number {
  return plan.entries.length === 0 ? 0 : 1;
}
