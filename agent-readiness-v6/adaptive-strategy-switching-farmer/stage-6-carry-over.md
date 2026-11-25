# Stage 6 — Carry-over

Stage verdict: Fully supported by source — pause/resume/cancel semantics, auto-resume, content-addressed idempotency, and Night automation are wired with resume conditions enforced in every path.

## Scope

`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; `autoResumeDecision`, paused/overdue orders, Night automation, and continued costs after pivot.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`); clock tool `advance_one_day` | source-verified |
| Provider schema / fallback / aliases | `conditions`/`workOrderId` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; idempotency key; `advance_one_day` dry-run branch | source-verified |
| Handler | scheduler handlers call `autoResumeDecision` and `setResumeConditions` | source-verified |
| Engine mutation | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`, `#applyResumeCancel`, `#autoResumePlan`; `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` Night path calls `autoResumePlan`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Persisted state / invariants | paused/overdue fields, resume conditions; `src/farmbench/engine/state/invariants-extra.ts` work-order bounds | source-verified |
| Observation | `get_work_order_resume`, `src/farmbench/engine/observe.ts#buildObservation` resume telemetry | source-verified |
| Ledger / NAV / scoring | sunk work-order costs remain in ledger; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads cash/NAV | source-verified |

## Positive path

A paused order carries resume conditions; `autoResumeDecision` resumes when conditions are met and cancels past the overdue threshold; `advance_one_day` respects the dry-run preview and the horizon guard.

## Negative / guard path

Unmet resume conditions block resumption; stale machine holds release via `releaseStaleMachine`; a third identical failing call is locked with `LIMIT_REACHED`; the horizon guard prevents stepping past day 365 via `end_phase`.

## Source citations

- `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`, `#applyResumeCancel`, `#autoResumePlan`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`

## Findings

No stage-specific finding.
