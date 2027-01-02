/** Shared invoke gates for the direct and dispatcher tool paths.
 *
 * Both entry points execute through invokeToolCore, so one ordered guard
 * contract decides which code wins when several guards trip at once. The
 * chain is first-match: a call reports exactly one code, and that code names
 * the winning guard. Evaluation order:
 *   ROUND_BUDGET_EXHAUSTED
 *   → LIMIT_REACHED (three-strike lock on the identical failure key)
 *   → VALIDATION_ERROR (JSON-serializability)
 *   → PAYLOAD_TOO_LARGE
 *   → UNKNOWN_TOOL
 *   → PHASE_NOT_ALLOWED (tool's declared phase)
 *   → EXTERNAL_LABOR_DISABLED
 *   → VALIDATION_ERROR (dry_run / undefined args)
 *   → PHASE_NOT_ALLOWED (non-interactive night gate)
 *   → TOOL_NOT_AVAILABLE (missing prerequisite domain)
 *   → BANKRUPT
 *   → NO_CREW / PHASE_NOT_ALLOWED (available-tool gate)
 *   → VALIDATION_ERROR (argument shape and schema)
 *   → LIMIT_REACHED (attempt horizon) / NOT_IN_REFLECTION (end_day)
 * The round-budget guard has no effect in the Night window because
 * PHASE_WINDOWS.night.maxRounds is 0; the non-interactive night gate is what
 * blocks night writes.
 */

import { EMERGENCY_MICRO_LOAN_PREFIX } from '../engine/credit.ts';
import { termLoanPayoffCents } from '../engine/finance.ts';
import { bankruptcyReason } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';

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
  // The one terminal settlement action stays callable so an agent can execute
  // the forced-liquidation settlement; it is idempotent after the first call.
  if (tool.name === 'settle_insolvency') return false;
  if (tool.readOnly === false) return true;
  return !(tool.readOnly === true || tool.name.startsWith('get_'));
}

/**
 * Whether a call blocked by termination may still run because it cures a
 * defaulted emergency micro-loan. The microloan is the disclosed recoverable
 * instrument, so repaying the defaulted draw (when cash covers it) lifts the
 * `loan_default` terminal reason; every other mutation stays blocked.
 */
export function isTerminatedLoanDefaultCure(
  tool: { readonly name: string },
  state: FarmState,
): boolean {
  if (tool.name !== 'repay_term_loan') return false;
  if (bankruptcyReason(state) !== 'loan_default') return false;
  const defaultedLoanId = state.finance.defaultedLoanId;
  if (defaultedLoanId === undefined) return false;
  if (!defaultedLoanId.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) return false;
  const loan = (state.finance.termLoans ?? []).find(
    (candidate) => candidate.id === defaultedLoanId,
  );
  if (loan === undefined) return false;
  return state.finance.cashCents >= termLoanPayoffCents(loan);
}
