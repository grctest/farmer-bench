# Stage 5: Budget, labs and use

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: `manage_forage action=budget|test`, `forageCoverDays`, and optional `mix_tmr`/`manage_livestock action=feed`; verify the delayed RFV result, revaluation, feed consumption and budget effects without a second feed ledger.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `action=test` | `registry-work-order-forage.ts:225-235` -> `testForageLot` (`forage.ts:1329`) | source-verified | pass |
| Exposed | `action=budget` | `registry-work-order-forage.ts:236-260` -> `setForageBudget` (`forage.ts:1385`) | source-verified | pass |
| Effective | delayed result | `FORAGE_TEST_TURNAROUND_DAYS = 3` (`forage-constants.ts:4`) used `forage.ts:1356` | source-verified | pass |
| Effective | cover days | `forageCoverDays` (`forage.ts:1462`) | source-verified | pass |
| Effective | daily allowance | `dailyForageAllowanceKgPerHead` (`livestock-nutrition.ts:66`) | source-verified | pass |
| Observable | budget closure | `forageBudgetClosure` (`registry-work-order-forage.ts:252`, `346`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `test` takes `lotId`; `budget` takes `targetHeadDays` and an optional note (`registry-work-order-forage.ts:226`, `237-238`).
- **Registration/availability:** field_work domain, phase `M/A/E`.
- **Handler:** `testForageLot` records a pending test that resolves after the turnaround; `setForageBudget` stores head-day cover.
- **Engine mutation:** the RFV result revalues the lot when it resolves; feeding consumes the same hay inventory rows.
- **Scheduler/Night caller:** test resolution and spoilage run in `advanceForageNight` (`forage.ts:680`).
- **Persisted state/invariants:** tests and budget under `forage.tests`/`forage.budget`; `assertForageState` checks bounds and ids.
- **Observation/alert:** `pendingTests` count and `budgetClosure` in status (`329-331`, `346`).
- **Ledger/NAV:** one feed ledger: feeding consumes inventory; the budget is a readout, not a second ledger.
- **Source symbol:** `testForageLot` (`forage.ts:1329`).
- **Evidence class:** source-verified.

## Result

Labs are delayed by the shared turnaround authority and the budget is a readout over the single inventory ledger. No defect in the traced scope. Not re-probed at runtime.
