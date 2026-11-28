/** Shared invoke gates for the direct and dispatcher tool paths.
 *
 * Both entry points execute through invokeToolCore, so one ordered guard
 * contract decides which code wins when several guards trip at once:
 * ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL →
 * TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED.
 * Only envelopes, idempotency, failure locks, observation and persistence
 * remain dispatcher-only plumbing; the terminated-run predicate below is
 * shared by every path.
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
