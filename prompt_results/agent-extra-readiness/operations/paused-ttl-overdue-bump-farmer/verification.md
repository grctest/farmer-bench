# Verification - paused-TTL-overdue-bump farmer

## What was verified

- The TTL cap constant and its single comparator: `src/farmbench/engine/scheduler/carry-over.ts:96-107`.
- The Night TTL cancel, overdue bump and overdue cancel blocks: `src/farmbench/engine/scheduler/index.ts:2134-2244`.
- The bounded resume state machine and its four production callers: `src/farmbench/engine/scheduler/carry-over.ts:640-749`; `src/farmbench/engine/scheduler/index.ts:1646`, `1750`, `2272`; `src/farmbench/tools/registry/scheduler.ts:392`, `1207`, `1370`, `1474`.
- The absence of a `field` in every `ResumeDecisionContext` call site.
- The observation surface: `src/farmbench/engine/observe.ts:2725-2760` and `get_resume` at `src/farmbench/tools/registry/scheduler.ts:1160-1226`.
- Priority actually orders dispatch: `src/farmbench/engine/scheduler/work-orders.ts:1470-1514`.

## What was not verified

- No 365-day run was executed. Runtime is **not re-probed**; no dispatcher probe was authorized.
- No model provider was invoked.
- The realized number of TTL cancels, bumps and resumes in a seed-42 season is not measured.
- Profitability impact is not measured.

## Queries used

- `AUTO_CANCEL_PAUSED_DAYS|OVERDUE_BUMP_CAP|OVERDUE_AUTO_CANCEL_DAYS|autoResumeDecision` over `src/farmbench` (`*.ts`).
- `plowObligationResumeDecision|resumeContextFor` over `src/farmbench`.
- Direct reads of `carry-over.ts`, the scheduler Night block, `work-orders.ts` (pause/cancel/overdue/sort), `observe.ts` carry-over, and `registry/scheduler.ts` resume handlers.

## Evidence summary

| Evidence class | Used |
|---|---|
| source-verified | All five findings and every stage matrix. |
| committed-artifact | `README.md:3` scripted-year baseline (background only). |
| runtime-probed | None. |
| historical | F13-5 legacy paused-row shape. |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source (runtime **not re-probed**):

- F13-1: the Night TTL still calls `cancelWorkOrder` directly (`scheduler/index.ts:2147-2162`); only `applyResumeCancel` (`carry-over.ts:759-805`) posts sunk cost and emits `WEATHER_WINDOW_CLOSED`. The Night plan context still has no `sunkCostPerAcre` (`index.ts:2272-2289`), which the improved fix addresses.
- F13-2: `plowObligationResumeDecision` still requires `context.field` (`carry-over.ts:706-713`); none of the four production contexts supplies it.
- F13-3: `overdueCancelDue` still uses `>` (`carry-over.ts:539-548`) against `isPastAutoCancelThreshold`'s `>=` (`:105-107`).
- F13-4 (corrected): `overdueBumps` is never reset, but `work-orders.ts:500-506` explicitly documents "lifetime per order" and the notice reports a spent budget (`index.ts:2241`).
- F13-5: `pausedDays` still returns 0 on a null year stamp (`carry-over.ts:376-393`).
- NEW-01: `carryoverObservation` publishes `autoCancelDays: AUTO_CANCEL_PAUSED_DAYS` for every row (`observe.ts:2749`), including overdue rows governed by `OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:114`).

Could not be verified: realized TTL cancels, bumps and resumes in a seed-42 season; profitability impact. No dispatcher probe was authorized.

Queries used: `AUTO_CANCEL_PAUSED_DAYS|OVERDUE_BUMP_CAP|OVERDUE_AUTO_CANCEL_DAYS|autoResumeDecision`; `overdueBumps`; `resumeAfterTick`; `plowObligationResumeDecision|resumeContextFor`; `dueYearIndex`; direct reads of `carry-over.ts`, the scheduler Night block, `work-orders.ts`, `observe.ts:2650-2760` and `registry/scheduler.ts`.

Evidence-class summary: 5 original findings and 1 new finding are source-verified (F13-5 historical/legacy shape); none are runtime-probed.
