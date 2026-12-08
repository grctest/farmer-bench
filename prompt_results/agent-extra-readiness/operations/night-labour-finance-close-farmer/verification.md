# Verification - night-labour-finance-close farmer

## What was verified

- `advanceDelegationNight` fail-closed logic and critical-kind table (`src/farmbench/engine/delegation.ts:420-503`; `src/farmbench/engine/task-assignments.ts:59-149`).
- Its live callers and the double-call guard (`src/farmbench/engine/labor-system.ts:495`, `621`, `1135`).
- `advanceWorkerPerformanceNight` position (`src/farmbench/engine/labor-system.ts:497`, `1135`) relative to payroll (`931`).
- `settleWorkerPay` and `failedReviewWithholdingCents` (`src/farmbench/engine/labor.ts:351-393`, `431-449`), and the `justFailedTaskIds` filter (`src/farmbench/engine/labor-system.ts:623-638`).
- `createFinanceSystem` sequence and its position after labour (`src/farmbench/engine/finance-system.ts:142-208`; `src/farmbench/engine/systems.ts:200-229`).
- Owner-only branch flag usage (`src/farmbench/engine/labor-system.ts:591-609`).

## What was not verified

- No 365-day run and no dispatcher probe (runtime not re-probed).
- No model provider invoked.
- Realized withheld cents and score impact are not measured.
- The reorder probe was reasoned from source, not executed.

## Queries used

- `advanceDelegationNight|advanceWorkerPerformanceNight|runNightDomainPasses|settleWorkerPay|createFinanceSystem` over `src/farmbench/engine`.
- `TASK_KIND_SPECS|critical: true|get_delegation_status|get_task_queue` over `src/farmbench`.
- Direct reads of `delegation.ts`, `labor-system.ts`, `labor.ts`, `worker-performance.ts`, `finance-system.ts`, `systems.ts`, `task-assignments.ts`, `observe-views.ts`.

## Evidence summary

| Evidence class | Used |
|---|---|
| source-verified | All five findings and stage matrices. |
| committed-artifact | `README.md:3` baseline (background only). |
| runtime-probed | None. |
| historical | None. |

## Enhancement pass

- Re-verified against current source: `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:420-503`), the just-failed withholding filter (`src/farmbench/engine/labor-system.ts:623-638`), payroll settlement (`927-951`; `src/farmbench/engine/labor.ts:351-393,431-449`), the performance pass position (`labor-system.ts:497,931,1135`), the owner-only branch (`591-609`), the finance composer (`src/farmbench/engine/finance-system.ts:142-208`) and the system order (`src/farmbench/engine/systems.ts:163-231`).
- New: NEW-01 - `criticalUnreviewed` filters `status === 'accepted'` only (`src/farmbench/engine/observe-views.ts:2932-2937`), so failed unreviewed tasks drop out of the backlog alert (`3342-3353`).
- Could not be re-verified: realized withheld cents, score impact and the reorder probe - runtime not re-probed (seed 42, standard diversified farm, 365 days).
- Queries: `advanceDelegationNight|advanceWorkerPerformanceNight|runNightDomainPasses|settleWorkerPay|createFinanceSystem`, `withheldPayCents`, `criticalUnreviewed`, `failedReviewWithholdingCents`.
- Evidence classes: source-verified for all enhanced claims; committed-artifact `README.md:3` (background only); runtime-probed none; historical none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
