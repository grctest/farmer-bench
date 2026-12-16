# Stage 6 - Carry-over

Verdict: **Fully functional**.

Goal: paused/overdue orders resume or cancel by explicit rules after a pivot, and old enterprises keep incurring their real costs.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Resume tools | `set_resume_conditions`, `resume_work_order`, `get_work_order_resume` (`src/farmbench/tools/registry/scheduler.ts:1243,1305,1169`) | source-verified |
| Decision machine | `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`) - past-cap or closed window cancels with sunk-cost booking, operator pause holds, smoke/lightning/trafficability hold with enabling tool, unmet gates hold |
| Retirement bounds | `MACHINE_HOLD_DAYS` 5, `AUTO_CANCEL_PAUSED_DAYS` 21, `OVERDUE_AUTO_CANCEL_DAYS`, `OVERDUE_BUMP_CAP` 7 | source-verified |
| Manual resume | rebinds an available, qualified operator or refuses with `OPERATOR_EXHAUSTED` | source-verified |
| Day advance | `advance_one_day` uses the horizon rejection; sleep bounded by `MAX_END_DAY_TRANSITIONS` | source-verified |
| Night automation | `runNightAutomations` executes only enabled rules bound to a serviced asset | source-verified |
| Old-enterprise costs | lease rent, payroll, upkeep, interest continue on their Night clocks regardless of pivot | source-verified |

## Gate results

All applicable gates pass: decisions are state-derived, cancels book sunk cost, and idempotency keys are content-addressed so a phase change cannot replay a stale result.

No findings at this stage.
