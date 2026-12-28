import type { BatchCall } from '@/api/types.ts';
import type { PreviewResult } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Batch plan]]
export interface PlanEntry {
  readonly id: string;
  readonly actionId: string;
  readonly label: string;
  /** Human readout of the chosen fields, e.g. "F-1 · Quantity: 100". */
  readonly detail?: string;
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

export interface PlanPreviewTotals {
  readonly ok: number;
  readonly failed: number;
  readonly acres?: number;
  readonly costCents?: number;
}

/** Per-batch preview totals: ok/failed counts plus acreage and cost sums. */
export function planPreviewTotals(
  results: readonly PreviewResult[],
): PlanPreviewTotals | undefined {
  if (results.length === 0) return undefined;
  let acres = 0;
  let costCents = 0;
  let hasAcres = false;
  let hasCost = false;
  for (const result of results) {
    for (const [key, value] of Object.entries(result.details ?? {})) {
      if (typeof value !== 'number') continue;
      if (/acre/i.test(key)) {
        acres += value;
        hasAcres = true;
      } else if (/cost|cents|fee/i.test(key)) {
        costCents += value;
        hasCost = true;
      }
    }
  }
  return {
    ok: results.filter((result) => result.ok).length,
    failed: results.filter((result) => !result.ok).length,
    ...(hasAcres ? { acres } : {}),
    ...(hasCost ? { costCents } : {}),
  };
}

/**
 * Wraps a loose call list as one-call plan entries, so a free-form staging
 * list is validated by the same cap and phase-ending rules as a plan.
 */
export function planFromCalls(calls: readonly BatchCall[]): GamePlan {
  return {
    entries: calls.map((call, index) => ({
      id: `call-${index}`,
      actionId: call.name,
      label: call.name,
      calls: [call],
    })),
  };
}

/** Stable short digest of a call, so the same call retried keeps its id. */
function callDigest(call: BatchCall): string {
  const text = JSON.stringify({ name: call.name, args: call.args ?? {} });
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * Tags each call with a deterministic call id scoped to one submission. A
 * retry of the same submission reuses the id, so the dispatcher can replay the
 * first result instead of posting twice; different arguments get a different
 * id and still run. Caller-supplied ids are kept as they are.
 */
export function withCallIds(
  calls: readonly BatchCall[],
  scope: string,
): BatchCall[] {
  const bounded = scope.slice(0, 200);
  return calls.map((call, index) =>
    call.callId === undefined
      ? { ...call, callId: `${bounded}:${index}:${callDigest(call)}` }
      : call,
  );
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
