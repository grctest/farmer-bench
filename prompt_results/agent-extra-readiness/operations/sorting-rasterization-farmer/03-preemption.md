# Stage 3 — Preemption

**Question:** does `preemptForHigherPriority` pause the lower-priority active order on the same
machine, mark it stale and release the machine?

## Design intent

`lat.md/scheduler.md#Scheduling loop` names `preemptForHigherPriority` as the helper that lets
urgent work take resources; `:172` says preemption leaves resumable orders. `lat.md/state-model.md`
and `lat.md/invariants.md` require state transitions to stay structurally valid.

## What works — source-verified

- **Narrow eligibility.** `work-orders.ts#preemptForHigherPriority` (:1646) only considers orders
  with `status === 'active'`, holding the incoming `machineId` **or** `operatorId`, with strictly
  lower `priority` and a different `id` (:1667–1675). Same/ higher priority and unrelated orders
  are returned by reference. If both bindings are null it is a no-op (:1662).
- **Real mutation, legal transition, bindings released.** Each displaced order goes through
  `queueWorkOrder(order, reason)` (:1680) and is stamped `stale: true` (:1684).
  `queueWorkOrder` (:786) calls `assertTransition(order, 'queued')`; the `ALLOWED` table (:562)
  includes `active → queued`. For an active order `releasing` is true, so
  `withReleasedBindings(...)` clears `machineId` and `operatorId` — the scarce resource actually
  becomes free.
- **Return value is consumed on the live tick.** `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder`
  (:1624, called from the dispatch loop at :1309) calls `preemptForHigherPriority` at :1676; on
  `preemptedIds.length > 0` it returns the new order array, which the caller installs into
  `workingOrders`, `byId`, `boundMachineIds`/`boundOperatorIds` and recomputes
  `availableSlotsFor` (:1336–1349). The slot is therefore actually re-bookable in the same pass.
- **Agent-visible after the fact.** The displaced order's `status: 'queued'`, `stale: true` and
  `pausedReason: 'preempted by higher-priority order … (day …)'` are on the raw
  `get_work_orders` rows and on `WorkOrderObservation` (`stale`, `pausedReason`).

## Gaps / findings

- **Silent preemption (F4).** No `emit` effect is pushed for `preemptedIds` at
  `scheduler/index.ts:1336–1343`; the agent only discovers the displacement by reading order
  state after the tick. Contrast the run-cap fallback, which does emit an effect
  (`index.ts:1124–1130`).
- **Divergent duplicate path.** `index.ts#queuePreemptedHolder` (:1604) handles
  `paused_operator` holders and equal-priority "squad rotation" by writing `status: 'queued'`,
  clearing bindings and `pausedDay`/`pausedYearIndex` directly, bypassing `queueWorkOrder` and
  `assertTransition`. It is a live second preemption implementation with different stamping; a
  future change to one path will not automatically apply to the other.

## Fix

- In `scheduler/index.ts` near :1338, push `{ type: 'emit', code: 'WORK_ORDER_PREEMPTED',
  message: \`${preemptedId} preempted by ${order.id}\` }` into `effects` for each id, mirroring the
  mask-fallback effect pattern.
- Route `queuePreemptedHolder` through `queueWorkOrder` (plus the intended `stale`/pause stamp)
  so both preemption paths share the transition gate, or document why the direct write is
  required. Do not change state shapes without a doc/manifest update.

## Evidence

source-verified: `work-orders.ts#preemptForHigherPriority` (:1646) →
`scheduler/index.ts#preemptQueuedOrder` (:1624/1676) → dispatch loop (:1309/1336). No runtime probe.
