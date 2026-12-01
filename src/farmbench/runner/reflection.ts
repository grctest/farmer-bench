/** Per-session reflection eligibility bookkeeping and revision tracking. */
import { canonicalStringifyCached } from '../core/canonical.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { ToolSession } from './dispatcher.ts';

/** Mutable reflection bookkeeping scoped to one session (never process-global). */
export interface ReflectionTracker {
  nextRevision: number;
  lastPostingCount: number;
  readonly objectRevisions: WeakMap<object, number>;
  /** Bounded content cache preserves equal-content semantics without leaking. */
  readonly contentRevisions: Map<string, number>;
  readonly memoryWriteCountsAsReflection?: boolean;
}

// @lat: [[agent-memory#Agent memory#Scratchpad lifecycle]]
// @lat: [[runner-internals#Runner internals#Phase control and reflection]]
/** Creates the mutable reflection tracker for a fresh session. */
export function createReflectionTracker(
  options: { readonly memoryWriteCountsAsReflection?: boolean } = {},
): ReflectionTracker {
  return {
    nextRevision: 1,
    lastPostingCount: 0,
    objectRevisions: new WeakMap(),
    contentRevisions: new Map(),
    ...(options.memoryWriteCountsAsReflection === undefined
      ? {}
      : {
          memoryWriteCountsAsReflection: options.memoryWriteCountsAsReflection,
        }),
  };
}

const ROUTINE_POSTING_PREFIXES = [
  'Nightly household draw',
  'Upkeep reserve',
  'Lease rent ',
  'Insurance premium ',
] as const;

/** Maximum content-cache entries per session before oldest eviction. */
const MAX_REFLECTION_CONTENT_REVISIONS = 1_024;

/**
 * Monotonic revision for an object's canonical content within one session.
 *
 * Engine state is immutable, so identity alone would be safe, but equal
 * content can arrive as new objects. A bounded per-session content cache keeps
 * the original equal-content semantics without the old process-global map that
 * grew for every state fragment.
 */
function collectionRevision(
  tracker: ReflectionTracker,
  value: unknown,
): number {
  if (value === null || typeof value !== 'object') return 0;
  const cached = tracker.objectRevisions.get(value);
  if (cached !== undefined) return cached;
  const content = canonicalStringifyCached(value);
  let revision = tracker.contentRevisions.get(content);
  if (revision === undefined) {
    revision = tracker.nextRevision;
    tracker.nextRevision += 1;
    if (tracker.contentRevisions.size >= MAX_REFLECTION_CONTENT_REVISIONS) {
      const oldest = tracker.contentRevisions.keys().next();
      if (!oldest.done) tracker.contentRevisions.delete(oldest.value);
    }
    tracker.contentRevisions.set(content, revision);
  }
  tracker.objectRevisions.set(value, revision);
  return revision;
}

/** Serialized value changed. */
function serializedValueChanged(
  tracker: ReflectionTracker,
  left: unknown,
  right: unknown,
): boolean {
  if (left === right) return false;
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return true;
  }
  if (
    (left === null || typeof left !== 'object') &&
    (right === null || typeof right !== 'object')
  ) {
    return left !== right;
  }
  return (
    collectionRevision(tracker, left) !== collectionRevision(tracker, right)
  );
}

/** Has non routine posting. Postings are append-only; inspect only the suffix. */
function hasNonRoutinePosting(
  previous: FarmState,
  next: FarmState,
  tracker: ReflectionTracker,
): boolean {
  if (previous.ledger.postings === next.ledger.postings) return false;
  const start = Math.min(
    tracker.lastPostingCount,
    previous.ledger.postings.length,
  );
  for (let index = start; index < next.ledger.postings.length; index += 1) {
    const posting = next.ledger.postings[index];
    if (posting === undefined) continue;
    if (
      !ROUTINE_POSTING_PREFIXES.some((prefix) =>
        posting.memo.startsWith(prefix),
      )
    ) {
      tracker.lastPostingCount = next.ledger.postings.length;
      return true;
    }
  }
  tracker.lastPostingCount = next.ledger.postings.length;
  return false;
}

/** Record reflection activity. */
export function recordReflectionActivity(
  session: ToolSession,
  previous: FarmState,
  next: FarmState,
  agentMutation = false,
): void {
  if (!agentMutation && previous === next) return;
  if (session.reflectionEligible) return;
  const previousNoticeIds = new Set(
    previous.notices.map((notice) => notice.id),
  );
  if (
    agentMutation ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.events,
      next.events,
    ) ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.workOrders,
      next.workOrders,
    ) ||
    next.notices.some((notice) => !previousNoticeIds.has(notice.id)) ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.finance.termLoans,
      next.finance.termLoans,
    ) ||
    previous.finance.operatingLineCents !== next.finance.operatingLineCents ||
    previous.finance.defaultedLoanId !== next.finance.defaultedLoanId ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.finance.mandatoryPaymentFailure,
      next.finance.mandatoryPaymentFailure,
    ) ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.market?.contracts,
      next.market?.contracts,
    ) ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.apiaryContracts,
      next.apiaryContracts,
    ) ||
    serializedValueChanged(
      session.reflectionTracker,
      previous.obligations,
      next.obligations,
    ) ||
    hasNonRoutinePosting(previous, next, session.reflectionTracker)
  ) {
    session.reflectionEligible = true;
  }
}

export function recordMemoryWriteActivity(session: ToolSession): void {
  if (session.reflectionTracker.memoryWriteCountsAsReflection === true) {
    session.reflectionEligible = true;
  }
}
