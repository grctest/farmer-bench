# Stage 6 — Scheduler passes

Question: do nightly scheduler passes run after the standing rules, in order?

## What works

- **source-verified** within `createSchedulerSystem` the automation block runs first
  (`scheduler/index.ts:2310-2340`), and the carry-over/resume/dispatch passes follow in the same
  call: stale/overdue handling at `:2354-2430`, resume decisions at `:1837-1938`, dispatch at
  `:738`.
- **source-verified** the Night block applies paused TTL, owner pause carry-over, operator release, stale-machine release, overdue anchoring/bump/cancel, and preempt/dispatch, in that source order.
- **source-verified** the automation's `working` state (with notices) is the base for the later passes, so rule effects are visible to the same Night's dispatch.

## Gaps

- The relative order of the automation passes and the dispatch passes is implicit in one large function body; no test or named constant pins it.

## Fix

- Extract the Night pass list into a named ordered array (like `CANONICAL_SYSTEM_ORDER`) and assert it in a test.
