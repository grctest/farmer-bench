# 07 — Bypass probe

## Question
Can a generic cancel path or a night pass skip the resume decision?

## Documented intent
Docs: `autoResumeDecision` is the re-validation state machine governing resume/cancel.

## Source-verified trace
`tools/registry/scheduler.ts#cancel_work_order`:442-477 calls `cancelWorkOrder(order, reason)` directly with **no** `autoResumeDecision`, no `WEATHER_WINDOW_CLOSED` and no sunk cost — it accepts a paused order. Night pass inline cancels at `scheduler/index.ts`:1898-1914 (paused TTL) and :1952-1970 (overdue) also bypass the decision and `applyResumeCancel`.

## Runtime probe
Not probed (generic cancel on a paused order requires an engineered session); source-verified caller chain is direct.

## Verdict
**BROKEN (High):** the bounded decision is bypassable. A generic tool cancel and both night inline cancels can cancel paused/overdue work without the decision's gate order or sunk-cost settlement.

## Finding and fix
Route paused-status cancels through `autoResumeDecision`+`applyResumeCancel`, or reject `cancel_work_order` on paused orders with an enabling tool.

**Fix:** High
