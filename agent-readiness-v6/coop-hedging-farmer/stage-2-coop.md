# Stage 2 — Co-op

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`join_coop`, `coop_capital_call` or `schedule_coop_capital_call`, `record_coop_failure`, and `leave_coop`: shares, cash/equity postings, payable scheduling, Night settlement, patronage split, failure write-down, and NAV haircut.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries` names join/capital/schedule/failure/leave | `finance`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `shares`, `callPct/call` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | numeric validation |
| Handler | finance invokes | `capitalCallCents` engine-derived; caller cannot set amount |
| Engine mutation | `src/farmbench/engine/coop.ts#capitalCallCents`, `#coopEquityValueCents`, `PATRONAGE_CASH_PCT`, `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`, `#writeDownCoopFailure`, `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | equity debit / cash credit; Night calls and write-down |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts` calls co-op capital/writedown; `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls patronage; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` runs shared night domain passes | confirmed live callers |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | equity/liability bounds |
| Observation | `get_coop_equity` | equity and memberships visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | equity bucket and cash once |

## Positive path

`coop_capital_call` debits `coop_equity` and credits cash by `capitalCallCents(equity, callPct)`; the scheduled variant settles in the Night lending pass. `patronageNight` pays the cash share at `PATRONAGE_CASH_PCT`; `writeDownCoopFailure` applies the failure haircut. `leave_coop` ends membership.

## Negative / guard path

`VALIDATION_ERROR` for no membership, empty call, or invalid percent; `INSUFFICIENT_FUNDS` when cash is short. Repeated failure write-downs are guarded by annual state.

## Findings

No stage-specific finding.
