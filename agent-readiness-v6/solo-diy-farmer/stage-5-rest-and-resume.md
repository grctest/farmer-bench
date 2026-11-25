# Stage 5 — Rest and resume (solo)

**Stage verdict:** Partially functional.

**Scope:** Sleep/Night settlement, carry-over, `autoResumeDecision`, repair/weather recovery, `activate_work_order`; orders survive a rest day when conditions permit, operator pauses do not auto-resume, stale orders cancel with honest sunk costs.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/clock.ts#clockToolEntries` | source-verified | Clock/scheduler tools. |
| Provider schema / aliases | `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (53) | source-verified | Sleep parsing. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (724–736), `#MAX_END_DAY_TRANSITIONS` guard (1251–1270) | source-verified | Horizon clamping and round guard. |
| Handler | `src/farmbench/tools/registry-work-order-activation.ts:700-741` | source-verified | Resume path calls `resumeWorkOrder`. |
| Engine mutation | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel` | source-verified | Resumable/cancelable policy. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Night auto-resume wired. |
| Persisted state / invariants | `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` | source-verified | Paused→active/cancel/failed transitions. |
| Observation | `src/farmbench/tools/registry/scheduler.ts:934-1004` | source-verified | `get_work_order_resume` forecast. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Sunk costs on cancel. |

## Positive path

Night scheduler calls `autoResumeDecision`; paused weather/zone-blocked orders resume when gates clear, operator pauses do not auto-resume, and `get_work_order_resume` exposes the condition.

## Negative / guard path

The `end_phase` horizon guard at `dispatcher.ts:1198-1223` is skipped when `wake_in_days` is supplied, relying on `clampSleepToHorizon` for multi-day requests. That clamp is source-verified but not runtime-probed, so no final-day boundary claim is made here.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
