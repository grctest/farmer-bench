# Stage 6 — Carry-over

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; `autoResumeDecision`, paused/overdue orders, Night automation and continued costs after pivot.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | carry-over/scheduler tools registered once. | source-verified |
| Reachable | Work-order state prerequisites; pause/resume conditions. | source-verified |
| Executed | `autoResumeDecision` called by Night scheduler and scheduler tools. | source-verified |
| Effective | Paused/overdue orders resume or cancel on schedule; carry-over costs persist. | source-verified |
| Observable/recoverable | `get_work_order_resume` discloses conditions; enabling tools named. | source-verified |
| Settled/durable | Wages/lease/carry-over post once across ticks. | source-verified |
| Repeatable/economical | Content-addressed idempotency after phase changes; no silent work stoppage. | source-verified |

## Complete trace

- **Public tool / action and schema:** `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`.
- **Registration and availability predicate:** `schedulerToolEntries`; work-order presence.
- **Handler:** `setResumeConditions`/`autoResumeDecision` manage pause/resume/cancel.
- **Engine mutation:** Orders resume/cancel; carry-over costs persist.
- **Scheduler / Night caller:** `runScheduler` calls `autoResumeDecision`; Night automation active.
- **Persisted state and invariants:** Content-addressed idempotency; `assertStateInvariants`.
- **Observation / alert:** Resume conditions observable with enabling tools.
- **Ledger / NAV / settlement:** Carry-over wages/lease post once.

Exact source symbols: src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions / #autoResumeDecision; src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries; src/farmbench/runner/dispatcher.ts#invokeTool.

## Positive path

Pivot mid-season and confirm a paused order resumes via Night automation with carry-over costs once.

## Negative / guard path

Set invalid resume conditions; assert specific rejection and unchanged work-order state.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
