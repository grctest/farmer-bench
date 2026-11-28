# Stage 4 — Carry-over

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_work_order_resume`, `set_resume_conditions`, `resume_work_order`; rule/asset persistence, paused-order revalidation, stale cancellation, no silent auto-resume of operator pauses.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scheduler tools registered once. | source-verified |
| Reachable | requires paused order with conditions. | source-verified |
| Executed | `autoResumeDecision`/`applyResumeCancel` run at carry-over. | source-verified |
| Effective | resumes only when windows/conditions/resources hold. | source-verified |
| Observable/recoverable | resume status and cancel reasons surfaced. | source-verified |
| Settled/durable | sunk cost booked once on stale cancel. | source-verified |
| Repeatable/economical | operator pauses not silently auto-resumed. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_work_order_resume`, `set_resume_conditions`, `resume_work_order`.
- **Handler:** `tools/registry/scheduler.ts#schedulerToolEntries`.
- **Engine mutation:** `scheduler/carry-over.ts#autoResumeDecision` / `#resumeConditionsMet` / `#applyResumeCancel`.
- **Scheduler/Night caller:** `runScheduler` carry-over pass.
- **Persisted state/invariants:** pause aging bounds.
- **Observation/alert:** resume alerts.
- **Ledger/NAV:** sunk cost posted once on cancel.
- Exact symbols: src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision / #resumeConditionsMet / #applyResumeCancel; src/farmbench/engine/scheduler/index.ts#runScheduler.

## Positive path
Carry a paused order past a tick; assert conditions revalidated and resume binds resources.

## Negative / guard path
Let a paused order go stale; assert cancellation and one sunk-cost posting, no silent resume.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
