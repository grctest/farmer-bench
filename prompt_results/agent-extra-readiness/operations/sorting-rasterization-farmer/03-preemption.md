# 03 — Preemption

## Question

Drive `preemptForHigherPriority` against a lower-priority active order on the same machine: is it paused, marked stale and the machine released?

## Contract in the docs

- `lat.md/scheduler.md#Scheduling loop`: "`preemptForHigherPriority` lets urgent work take resources" and "preemption leaves resumable orders".
- `lat.md/scheduler.md#Coverage and zones`: "Partial completion therefore survives pause/resume without a geometry lookup in the scheduler tick."

## Source trace

`src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` (L1682):

- Requires a `machineId` or `operatorId` on the incoming order; otherwise it returns a copy of the list with no preemptions.
- Only touches orders where `status === 'active'`, the order holds the incoming machine or operator, `order.priority < incoming.priority`, and `order.id !== incoming.id`.
- Requeues the displaced order through `queueWorkOrder` (L822) and stamps `stale: true`. `queueWorkOrder` releases both bindings (`machineId: null`, `operatorId: null`) and sets `status: 'queued'` with the preemption reason; it preserves `coverage` and `zoneProgress` unchanged.

Live caller chain:

`src/farmbench/engine/scheduler/index.ts#runScheduler` queued-dispatch loop (L1324) → `preemptQueuedOrder` (L1647) → `preemptForHigherPriority` (L1699). `preemptQueuedOrder` tries only candidates with `priority < incoming.priority` (or squad starvation on equal priority) and `canUse(held)` so an order does not preempt a resource it cannot use. `paused_operator` holders are requeued through the separate `queuePreemptedHolder` branch.

Note: `preemptForHigherPriority` releases the operator as well as the machine for an `active` holder. The doc wording ("the displaced order rejoins the queue with bindings released") matches the code.

## Probe observations (`--seed 1`)

Exported-helper probe (`probes/probe-sorting-rasterization.seed1.ts#preempt`):

- An active `WO-LOW` (priority 1, machine `M-1`, operator `W-owner`, 20/40 acres done) facing an incoming priority-5 order on `M-1`:
  - `preemptedIds: ["WO-LOW"]`
  - `displacedStatus: "queued"`, `machineId: null`, `operatorId: null`, `stale: true`
  - `coverageSurvived: true` (same `doneAcres` 20 and same `doneRuns`)
  - `samePriorityUntouched: true`, `higherPriorityUntouched: true`
  - `assertCoverageInvariants` accepts the displaced order.
- `queueWorkOrder` release transition sanity: status `queued`, both bindings null, `doneAcres` kept.

Engine-level live dispatch probe (`probes/probe-dispatcher.seed1.ts#livePreemption`):

- With capacity `{crew:1, machines:1, trucks:0}`, an active priority-1 order holding the single fleet slot and a queued priority-9 order: after one scheduler tick the high order is `active` (machine `chisel_plow_12ft`, driver `W-owner`), the low order is `queued`, `machineId: null`, `operatorId: null`, `stale: true`, `pausedReason: "preempted by higher-priority order WO-PR-HIGH (day 0:1)"`, with `doneAcres: 12.57` / `progressPct: 62.86` preserved.
- Four subsequent `runTick` calls drive the new active order to `complete` with `maskDetail: "full"`, `runCount: 1`, `zoneProgress: {"Z-01": 100}`.

`tests/unit/engine/queue-discipline.test.ts` also covers the live dispatch preemption path (passes).

## Verdict for this stage

**Pass.** Preemption is live through the scheduler pass, deterministic, lowers both resource bindings, records `stale: true` and a named reason, and preserves acres and mask runs across the requeue. No scheduler invariant break observed.

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`preempt`, `queueRelease`).
- `probes/probe-dispatcher.seed1.ts` → `.out` (`livePreemption`, `liveMaskTrace`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`, `#queueWorkOrder`; `src/farmbench/engine/scheduler/index.ts#runScheduler` (L1324), `#preemptQueuedOrder` (L1647).
- Test: `tests/unit/engine/queue-discipline.test.ts` (passes).

