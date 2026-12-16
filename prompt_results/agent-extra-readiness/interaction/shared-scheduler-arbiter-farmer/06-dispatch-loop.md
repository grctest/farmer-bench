# Stage 6 - Dispatch loop

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/index.ts#runScheduler` is wired into the
  `scheduler` tick slot (`createSchedulerSystem`, systems.ts:160-174) and
  recomputes capacity every tick from state (index.ts:676-711).
- The dispatch loop pops through `selectNextQueuedOrder` (index.ts:1247), then
  checks field trafficability, infrastructure blocks, truck slots, machine
  capability and operator qualification before binding
  (index.ts:1252-1319).
- Completed orders are settled in the same loop and `WORK_ORDER_COMPLETE` is
  emitted (index.ts:1204-1210), and settlement faults are captured as
  `settlementFailedReason` plus one deduplicated notice (documented in
  `lat.md/finance-night.md#Night and work-order wiring`).
- Night resume uses the same comparator (index.ts:1740-1775) and refuses to
  resume a grounded machine (index.ts:2237-2249).

## What is broken or missing

- A queued order that is unselectable (unknown field, untrafficable, blocked
  infrastructure) is skipped with `continue` but remains queued, and the loop
  removes it from `pendingQueued` first; it is retried next tick. That is
  correct, but nothing records the skip count, so an agent cannot tell a
  permanently blocked order from a busy one.
- The loop has no round cap of its own; it is bounded by available slots.

## Fix

- Increment a persisted `skippedTicks`/`lastSkipReason` on the order when a
  dispatch attempt fails a gate, and surface it in the paused/blocked rail.
