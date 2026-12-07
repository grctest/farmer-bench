# Stage 1: Trigger

Insolvency is reached through documented cash/payable/NAV conditions computed from state, never from a caller claim.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | No dedicated trigger tool; agent drives cash via normal spending tools. `get_insolvency_status` observes. |
| Schema | `get_insolvency_status` takes no arguments (read-only, phase `*`). |
| Registration/availability | `financeToolEntries`, `src/farmbench/tools/registry/finance.ts:1502`; no `available` predicate; provider-visible via `nonPlaceholderTools` (`src/farmbench/tools/registry.ts:778`). |
| Handler | `invoke` calls `bankruptcyReason(state)` and `terminalSettlementPayout(...)` read-only (`finance.ts:1509-1543`). |
| Engine mutation | None (read-only). Trigger state is written by Night: `insolventDays` / `mandatoryPaymentFailure` (`src/farmbench/engine/finance/lending-night.ts:193-203`). |
| Scheduler/Night caller | `lending-night` runs in the finance Night pass; `bankruptcyReason` is read by dispatcher, personas, scripted runner, observe. |
| Persisted state/invariants | `state.finance.insolventDays`, `defaultedLoanId`, `mandatoryPaymentFailure`, `negativeCashDays`; `assertStateInvariants` checks `finance.insolventDays` (`src/farmbench/engine/state/invariants.ts:1442`). |
| Observation/alert | `get_insolvency_status` returns `insolvent`, `reason`, `navCents`; named forced-liquidation deadline (`src/farmbench/engine/scoring.ts:1536-1594`). |
| Ledger/NAV | Trigger reads NAV; no posting. |
| Source symbol | `src/farmbench/engine/scoring.ts#bankruptcyReason` (1516). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: `get_insolvency_status` is argument-free and read-only.
2. Registration: present once in `financeToolEntries`, included in `TOOL_REGISTRY` (`registry.ts:164`).
3. Availability: phase `*`, no prerequisite, no placeholder.
4. Handler: derives `reason` from state only.
5. Engine mutation: `insolventDays` incremented in `lending-night` when `computeNav(next).total < 0`, reset to 0 otherwise.
6. Scheduler/Night: `lending-night` is a finance Night step.
7. Persisted invariants: fields live in `FinanceState` (`state/finance-state.ts:22`) and are validated.
8. Observation: reason codes `loan_default`, `payment_failure_cascade`, `insolvent`, `persistent_negative_cash`.
9. Ledger/NAV: reads NAV, no posting.
10. Evidence: source-verified.

Reason codes and thresholds:
- `loan_default` when `defaultedLoanId` set.
- `payment_failure_cascade` when `mandatoryPaymentFailure` set (`obligations-night.ts:240-241`).
- `insolvent` when `insolventDays >= 3`.
- `persistent_negative_cash` when cash < -200000, debt >= operating line, and `negativeCashDays >= 5`.

## Verdict

Fully functional in source: the trigger is state-derived and cannot be forged by a caller. Exact day of insolvency depends on the agent's spending and is not computed here without a runtime probe.
