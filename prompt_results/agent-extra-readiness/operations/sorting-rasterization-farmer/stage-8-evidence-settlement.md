# Stage 8 - Evidence and settlement

Does the probe show sorting, preemption and both caps producing the documented behavior in real work-order state, or are the guarantees cosmetic?

## What works

- All three guarantees are in the canonical state and therefore in every snapshot and hash: sorted dispatch operates on `state.workOrders` (`src/farmbench/engine/scheduler/index.ts:764`); preemption rewrites orders through `queueWorkOrder` (`work-orders.ts:1624-1645`); coverage (`doneRuns`, `zoneProgress`, `doneAcres`) is persisted on the order (`work-orders.ts:1302-1318`) and validated by `assertCoverageInvariants` before it leaves `advanceWorkOrder` (`:1319`).
- The fallback note is wired into the live effect stream (`src/farmbench/engine/scheduler/index.ts:1108-1125`), so a cap-driven fallback is agent-visible as a `WORK_ORDER_MASK_FALLBACK` notice, not only in tests.
- Unit-test intent covers the caps and the note (read only, not run): `tests/unit/engine/work-orders-zones.test.ts:672`, `tests/unit/engine/p2-capacity-night-controls.test.ts:646`, `tests/unit/engine/enh-slice-19.test.ts:134,167-171`.

## What is broken or missing

- **No runtime probe was executed** in this audit: the batch rules forbid running the requested `bun` probe script, so the "drive the exported symbols with an `onNote` sink" evidence is source-derived only. Every runtime claim here is unverified.
- **`FB-05-03` (Low): no durable per-order fallback record** (see stage 5); the notice is ephemeral and repeated, and the compact observation omits coverage.
- Preemption and sorting leave no dedicated audit rows; their evidence is the resulting order list in snapshots, so a disputed preemption must be reconstructed by diffing states.
- Cap-driven fallback versus resolution-driven behavior cannot be distinguished from the persisted order alone (permille bands vs cell runs is a shape heuristic); `FB-05-01` shows the column cap is not even part of the decision.

## How to fix

- Persist `coverage.maskMode` and `maskFallbackReason` on the order and add them to the observation.
- Optionally record a `schedulerAudit` tail (dispatch order ids, preempted ids, fallback reasons) in the phase-resolution payload, so a year's archive can prove sorting/preemption/caps without replaying every mask.

## Evidence

- `src/farmbench/engine/scheduler/index.ts:764,1108-1145`; `src/farmbench/engine/scheduler/work-orders.ts:1302-1319,1624-1645`.
- `tests/unit/engine/work-orders-zones.test.ts:672`; `tests/unit/engine/p2-capacity-night-controls.test.ts:646`; `tests/unit/engine/enh-slice-19.test.ts:134,167-171`.
- `lat.md/scheduler.md#Scheduling loop`; `lat.md/scheduler.md#Coverage and zones`.
- Runtime: not re-probed.
