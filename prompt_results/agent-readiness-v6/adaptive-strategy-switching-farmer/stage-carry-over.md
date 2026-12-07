# Stage 6: Carry-over

Pause, resume and cancel work across a strategy switch.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`. |
| Schema | order id + conditions record. |
| Registration/availability | `registry/scheduler.ts:1158,1232,1294`; `registry/labor.ts:840`. |
| Handler | `setResumeConditions` (`scheduler/carry-over.ts:207`), `autoResumeDecision` (`:640`). |
| Engine mutation | work-order resume conditions and status. |
| Scheduler/Night caller | `runScheduler` calls `autoResumeDecision` (`scheduler/index.ts:1646,1750`). |
| Persisted state/invariants | resume conditions on the order. |
| Observation/alert | resume readout tool. |
| Ledger/NAV | paused work keeps carrying costs. |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (640). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: exact names.
2. Registration: single.
3. Availability: phase-based.
4. Handler: conditions validated.
5. Engine mutation: order fields.
6. Scheduler: Night auto-resume consults conditions.
7. Invariants: order state validated.
8. Observation: `get_work_order_resume` discloses decision.
9. Ledger: carry-over costs continue.
10. Evidence: source-verified.

## Verdict

Fully functional in source. Whether old enterprises keep incurring costs after a pivot depends on whether the agent cancels them; paused orders remain. Runtime not re-probed.
