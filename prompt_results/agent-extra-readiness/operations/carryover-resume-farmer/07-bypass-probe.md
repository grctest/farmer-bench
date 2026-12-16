# Stage 7 — Bypass probe

Question: can a generic cancel path or a Night pass skip the resume decision?

## What works

- **source-verified** the Night carry-over pass (`scheduler/index.ts:2354-2430`) applies the pause
  TTL and overdue cancel directly with `cancelWorkOrder`, and the resume pass applies
  `autoResumeDecision` separately (`:1837`). So the *cap enforcement* does not depend on the
  resume decision, and a paused order cannot dodge the TTL.
- **source-verified** an agent's explicit `cancel_work_order` action likewise cancels directly;
  that is an intentional agent decision, not an automatic bypass.
- **source-verified** the resume decision is not skipped on the resume path: `resumeWorkOrder`
  is called only after `decision.action === 'resume'` (`scheduler/index.ts:1854-1862`), and the
  same guard wraps the tool path (`tools/registry/scheduler.ts:403`).

## Gaps

- The Night TTL path compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline
  (`scheduler/index.ts:2360-2364`) instead of `isPastAutoCancelThreshold`, contradicting the
  helper's doc ("Both the night stale-cancel path and `autoResumeDecision` call this helper").
- The Night TTL cancels every paused kind, while `autoResumeDecision` cancels only
  `isPausableCancelKind(cancelKind)` orders; the "single cancel path ... never differs by kind"
  comment in `autoResumeDecision` is therefore not literally true.

## Fix

- Call `isPastAutoCancelThreshold` in the Night pass, and route the Night cancel through one
  shared `pausedOrderCancelDecision` so kind handling is identical.
