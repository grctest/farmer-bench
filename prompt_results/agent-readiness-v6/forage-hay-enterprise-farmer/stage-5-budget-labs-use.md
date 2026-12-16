# Stage 5 - Budget, labs and use

Verdict: **Fully functional**.

Goal: set a head-day budget, run delayed lab tests, read cover days, and feed a home herd through the one feed ledger.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Budget tool | `manage_forage action=budget` (`src/farmbench/tools/registry-work-order-forage.ts:237`) -> `setForageBudget` (`src/farmbench/engine/forage.ts:1472`), bounded by `MAX_FORAGE_BUDGET_HEAD_DAYS`, validated against safe feed quantity/ledger value | source-verified |
| Cover days | `forageCoverDays` (`:1549`), `forageBudgetClosure` (`:1610`); Night buys only a deficit (tool description, `:44`) | source-verified |
| Lab test | `manage_forage action=test` (`:226`) -> `testForageLot` (`:1416`), delayed by the shared `FORAGE_TEST_TURNAROUND_DAYS` (dependency-free constant, `forage-constants.ts`) with a noisy RFV result | source-verified |
| RFV propagation | tested lot revalues the bound inventory lot (`:154-159`), sale price scales with RFV | source-verified |
| Feed use | `manage_livestock action=feed` draws the same hay lots; `mix_tmr` only for a ruminant TMR; `dailyForageAllowanceKgPerHead` (`livestock-nutrition.ts`) sizes herd need | source-verified |
| No second ledger | feeding consumes ordinary inventory lots; the forage seam references `inventoryLotId` rather than a parallel feed ledger | source-verified |

## Gate Results

All applicable gates pass: budget is an agent record over real inventory, the lab result is delayed and noisy, and feed consumption is one ledger.

No findings at this stage.
