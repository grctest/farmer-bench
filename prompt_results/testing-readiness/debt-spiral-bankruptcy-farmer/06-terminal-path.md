# 06 — Terminal bankruptcy path

**Gate fires: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/scoring.md#NAV and outcomes`, `lat.md/information-programs.md#Insolvency and support`: bankruptcy threshold, liquidation priority, debt discharge.

## Observed implementation

- `src/farmbench/engine/scoring.ts:1422-1440` — `bankruptcyReason(state)` returns the first reason: `loan_default`, `payment_failure_cascade`, `insolvent` (`insolventDays >= 3`), `persistent_negative_cash` (cash < −200000, debt >= operating line, `negativeCashDays >= 5`). `isBankrupt` at `:766-767` delegates to it; `scoreFarmRun` at `:968-976` resolves the terminal outcome from the same predicate.
- `src/farmbench/runner/dispatcher.ts:1143-1153` — the dispatcher rejects `isTerminatedCallBlocked(name)` calls with `BANKRUPT` and the concrete reason.
- `src/farmbench/runner/dispatcher.ts:1315-1317` — end-day cascade breaks when `isBankrupt(nextRun.state)`, so a mid-cascade bankruptcy does not spin.
- `src/farmbench/runner/dispatcher.ts:1579-1583` — `availableTools()` returns an empty list after bankruptcy.
- `src/farmbench/engine/fsa.ts:177-189` — `liquidationPriority` order cash → equipment → land → livestock → inventory (others 99); `:192-207` `debtDischarge`; `:222-250` `insolvencyRecovery` applies both.

## Assessment

Bankruptcy is single-authority across snapshots, dispatcher and scoring. The terminal check cannot be bypassed by a different call path in source. All prompt citations are valid; no finding specific to this stage.
