# 06 — Resume decision

## Question
Does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?

## Documented intent
Docs: the decision state machine encodes rules a generic path cannot bypass.

## Source-verified trace
`carry-over.ts#autoResumeDecision`:502-590 order: TTL cancel → window cancel → work-window hold → operator hold → gate/operator hold → resume. Night plan at `scheduler/index.ts`:2004-2027 applies cancel via `applyResumeCancel` (with sunk cost) and resumes with machine/operator re-validation (`applyResumeDecisionPlan`:1776-1833).

## Runtime probe
Not probed.

## Verdict
**BROKEN (High):** the night pass cancels paused (1898-1914) and overdue (1952-1970) orders with direct `cancelWorkOrder` **before** the decision plan at 2004, so those orders never reach `autoResumeDecision`/sunk-cost booking. The generic `cancel_work_order` tool (`registry/scheduler.ts`:442-477) also bypasses it.

## Finding and fix
Remove inline cancels and let the decision plan handle TTL/overdue cancels, or call `applyResumeCancel` from the inline branches.

**Fix:** High
