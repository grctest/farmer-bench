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
