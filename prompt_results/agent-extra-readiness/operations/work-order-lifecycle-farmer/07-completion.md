# Stage 7 — Completion

**Question:** does `completeWorkOrder` settle exactly once and fix the order as terminal?

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (:1529–1539) requires `progressPct >= 100` (else `TypeError`), is **idempotent** on `status === 'complete'` (returns the same object at :1533), calls `assertTransition(order, 'complete')`, and finalises via `withReleasedBindings` (null machine/operator) while stamping `lastMachineId`. `advanceWorkOrder` calls it at 100% coverage (:1182 legacy path, :1328 zoned path), so completion is driven by real progress, not a notice.
- **Settlement is once-only by construction** (this corrects the prior audit's F5): `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` (:153–165) checks for an existing operations-log row with the same `workOrderId` and a recordable action before appending (`already ? state : appendOperationsLogEntry(...)`). Its live caller `scheduler/index.ts:2538–2542` invokes it only for `progressed.order.status === 'complete'`.
- `lat.md/finance-night.md:55` documents the binding: "binds work-order completion to `recordCompletedWorkOrder`, and a settlement fault on a terminal order is recorded as `settlementFailedReason` plus one deduplicated `CROP_SETTLEMENT_FAILED` notice rather than an illegal `complete -> failed` transition."
- `verify_field` (`registry/scheduler.ts:820–900`) creates a fresh order and drives reserve → activate → advance → complete in one call (both standalone and capacity-aware branches), giving the agent a live tool path to a terminal `complete` order.

## What is broken / missing

- **It is not the only writer of terminal status (F6).** See stage 6: fish harvest, winterisation, tile repair and contractor synthetic orders write `status:'complete'` directly and therefore bypass idempotency-by-status, binding release, `lastMachineId`, `assertTransition` and the operations-log dedupe. Their effects settle by other seams, so "single settlement path" holds only for scheduler-driven orders.
- **Below-100% guard is a `TypeError` (F4).** `completeWorkOrder:1530–1532` throws an unexpected error type; harmless in the current verify path (hours are `ceil(acres/rate)+1`), but a latent harness fault for any future direct caller.
- No `settledTick`/`settlementId` is stamped on the order itself; once-only settlement relies on the operations-log row rather than on an order-level marker. A persisted state without that log row (e.g. an older snapshot) has no in-order proof that settlement happened.

## How to fix

- Introduce `settledTick`/`settlementId` on `WorkOrderState` and have `completeWorkOrder` stamp it; gate `recordCompletedWorkOrder` on both the complete status and the absence of the stamp, keeping the operations-log dedupe as a second line of defence.
- Convert the below-100% `TypeError` to a domain error (F4) and route the four direct writers through the guarded helper (F6).

**Evidence:** source-verified (work-orders.ts:1182/1328/1529–1539; operations-log.ts:153–165; scheduler/index.ts:2538–2542/143–175; registry/scheduler.ts:820–900; animal-enterprises.ts:1359; registry-work-orders.ts:2577; infrastructure.ts:1101; hire-contractor.ts:973). No runtime probe.
