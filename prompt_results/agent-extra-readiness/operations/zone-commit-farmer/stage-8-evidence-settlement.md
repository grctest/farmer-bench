# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that composition holds, or is it cosmetic?

## What works

- Committed zones persist on the order (`committedZones`), the composed field scalars persist on the field, and both are in the canonical state and every snapshot/hash (`src/farmbench/engine/scheduler/work-orders.ts:1372-1384`; `src/farmbench/engine/scheduler/index.ts:1302-1318` region; `src/farmbench/persistence/run-store.ts#commitPhaseImpl`).
- Each commit emits a `ZONE_COMPLETE` effect (`zone-commit.ts:85-89`) which flows through the scheduler's effect stream into notices, and the harvest log records zone harvests (`src/farmbench/engine/crop-zone-commit.ts:1187-1200`).
- The state invariant gate validates work-order progress and zone progress bounds on validated states (`src/farmbench/engine/state/invariants.ts:836-880`; `work-orders.ts:1474-1478`).

## What is broken or missing

- **`FB-06-01` (High)** means the settled evidence is misleading: the order and field look fully harvested/committed while the grain lot is absent from inventory. A year's archive would show `harvestLog` entries with no matching inventory - a discrepancy no invariant currently checks.
- No record ties a zone commit to the multiplier before/after, so composition evidence is only reconstructable by replaying the math (`FB-06-04`).
- The `ZONE_COMPLETE` notice is transient and bounded; `committedZones` is only visible in raw orders.
- Runtime behavior for a fixed-seed year was **not re-probed**.

## How to fix

- Add an invariant: for every harvest-work-order entry in `harvestLog`, a matching inventory lot (or an explicit sale/disposal record) exists; and `sum(zone acres committed) <= order.acres`.
- Persist a compact zone-commit audit (`{orderId, zoneId, operation, factor, before, after, tick}`) in the phase-resolution payload.
- Expose `committedZones` in the work-order observation.

## Evidence

- `src/farmbench/engine/scheduler/zone-commit.ts:85-89`; `src/farmbench/engine/scheduler/work-orders.ts:1372-1384,1474-1478`; `src/farmbench/engine/crop-zone-commit.ts:1187-1200`; `src/farmbench/engine/state/invariants.ts:836-880`; `src/farmbench/persistence/run-store.ts:1178-1235`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/engine-support.md#Zone commits and spatial health`.
- Runtime: not re-probed.
