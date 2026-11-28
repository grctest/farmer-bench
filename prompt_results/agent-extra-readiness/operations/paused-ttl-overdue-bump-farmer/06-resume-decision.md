# 06 — Resume decision

## Question
Does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?

## Documented intent
`lat.md/scheduler.md:51`: the decision state machine encodes rules a generic path cannot bypass.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:502-590` order: TTL cancel (via helper, `:519`) → closed-window cancel → work-window hold → operator hold → gate/operator hold → resume. Night `autoResumePlan` at `scheduler/index.ts:2004-2027` applies cancels via `applyResumeCancel` (sunk cost at `carry-over.ts:600-642`) and resumes via `#applyResumeDecisionPlan:1776-1833`. **But** the night pass cancels paused (`:1905`) and overdue (`:1962`) orders with direct `cancelWorkOrder` **before** the plan at `:2004`, so those orders never reach the decision. Generic `cancel_work_order` (`registry/scheduler.ts:449-483`) also bypasses it.

## Verdict
**BROKEN (High).** The bounded decision is bypassed by two night inline cancel branches and a generic tool cancel.

## Fix
Remove the inline cancels and let `applyResumeDecisionPlan` handle TTL/overdue cancels, or call `applyResumeCancel` from those branches; gate `cancel_work_order` on paused statuses.

**Evidence:** source-verified (`carry-over.ts#autoResumeDecision`, `applyResumeCancel`, `scheduler/index.ts:1905,1962,2004-2027`, `registry/scheduler.ts:449-483`).
