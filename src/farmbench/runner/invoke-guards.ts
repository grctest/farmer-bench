/** Shared invoke gates for the direct and dispatcher tool paths.
 *
 * Both entry points execute through invokeToolCore, so one ordered guard
 * contract decides which code wins when several guards trip at once:
 * ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL →
 * TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED.
 */

// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]
/** Whether a call is blocked on a terminated (bankrupt) run.
 *
 * `reflect` stays callable so a run can close out. Read-only tools stay
 * callable so audits and observations keep working after termination; this is
 * decided from the resolved tool's `readOnly` flag (an explicit
 * `readOnly: false` wins over a `get_` name), never from the name alone.
 */
export function isTerminatedCallBlocked(tool: {
  readonly name: string;
  readonly readOnly?: boolean;
}): boolean {
  if (tool.name === 'reflect') return false;
  if (tool.readOnly === false) return true;
  return !(tool.readOnly === true || tool.name.startsWith('get_'));
}
