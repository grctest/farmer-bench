# Stage 4 - Preemption

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`
  (work-orders.ts:1640-1682) only displaces `active` orders that hold the
  incoming order's machine or operator and have strictly lower priority; the
  displaced order is re-queued via `queueWorkOrder` and flagged `stale`.
- It is reachable from the live loop: `preemptQueuedOrder` in
  `src/farmbench/engine/scheduler/index.ts` calls it at index.ts:1682 after
  finding a candidate holder; the dispatch path calls `preemptQueuedOrder` when
  no slot/machine/operator is available (index.ts:1315-1319).
- Squad rotation (`starvesHolder`, index.ts:1646-1653) lets an equal-priority
  incoming order displace a holder whose squad last ran earlier, preventing
  one squad from camping a resource.

## What is broken or missing

- Preemption is resource-driven: it fires only when the *incoming* order needs
  the same machine/operator. A low-priority order waiting for a free slot while
  higher-priority work keeps arriving is not preempted; it relies on aging.
- A preempted order keeps `machineId`/`operatorId` released through
  `queueWorkOrder`; if the incoming then fails to bind, the resource may idle
  for that round.

## Fix

- After a failed bind following preemption, attempt to re-dispatch the
  preempted order in the same tick, or record the wasted slot in the order's
  diagnostics so the agent can see it.
