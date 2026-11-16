/** Shared invoke gates for the direct and dispatcher tool paths.
 *
 * Purpose: single contract for the guards both execution paths enforce, and
 * the one shared predicate extracted so far. The two paths still differ in
 * plumbing (envelopes, idempotency, failure locks, observation, persistence —
 * dispatcher only) and in guard precedence (see table below); a full
 * advanceOnce unification must reconcile precedence deliberately because which
 * code wins when several guards trip is observable behavior.
 *
 * Guard precedence today:
 * direct (invokeDirectTool):     UNKNOWN_TOOL → BANKRUPT → reflection-phase gate
 *                                → PHASE_NOT_ALLOWED → ROUND_BUDGET_EXHAUSTED.
 * dispatcher (invokeToolCore):   ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE →
 *                                UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT →
 *                                PHASE_NOT_ALLOWED → LIMIT_REACHED.
 * Shared (identical predicate):  terminated runs block every call except
 *                                `reflect` and `get_*` reads.
 * Owner: runner/. Sync: keep this table truthful until advanceOnce lands.
 */

// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]
/** Whether a call is blocked on a terminated (bankrupt) run.
 *
 * `reflect` stays callable so a run can close out; `get_*` reads stay
 * callable so audits and observations keep working after termination.
 */
export function isTerminatedCallBlocked(name: string): boolean {
  return name !== 'reflect' && !name.startsWith('get_');
}
