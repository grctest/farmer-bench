# 07 — Bypass probe

## Question
Can a generic cancel path or a night pass skip the resume decision?

## Documented intent
`lat.md/scheduler.md:51`: `autoResumeDecision` is the re-validation state machine governing resume/cancel; `lat.md/scheduler.md:53` says the shared comparator keeps read/mutate paths from disagreeing.

## Source-verified trace
`src/farmbench/tools/registry/scheduler.ts#cancel_work_order:449-483` calls `cancelWorkOrder(order, reason)` directly with no `autoResumeDecision`, no `WEATHER_WINDOW_CLOSED`, and no sunk-cost booking; it accepts a paused order. Night inline cancels at `src/farmbench/engine/scheduler/index.ts:1905` (stale paused) and `:1962` (overdue) similarly bypass the decision, which only runs later at `:2004-2027` via `autoResumePlan`/`applyResumeDecisionPlan`. `isPastAutoCancelThreshold` is not called in `scheduler/index.ts` night path (grep: only `carry-over.ts:519`, `automation.ts:426`), so the doc's "single shared comparator" claim is inaccurate.

## Runtime probe
**runtime-probed:** `--seed 1`, `cancel_work_order({id:'WO-001',reason:'bypass-probe'})` → `OK`, status `cancelled`; the order was proposed, so paused-status bypass is source-verified, not runtime-observed.

## Verdict
**BROKEN (High).** The bounded decision is bypassable by a generic tool cancel and both Night inline cancel paths.

## Fix
Gate paused-status cancels in `cancel_work_order` through `autoResumeDecision`+`applyResumeCancel`, and route night stale/overdue cancels through `applyResumeDecisionPlan`; call `isPastAutoCancelThreshold` at `scheduler/index.ts:1901`.

**Evidence:** source-verified callers + runtime-probed generic cancel.
