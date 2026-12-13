# Stage 3 - Completion

Does `applyZoneCompletion` fold exactly one zone into the field result?

## What works

- `applyZoneCompletion` (`src/farmbench/engine/scheduler/zone-commit.ts:66-96`) requires the zone to be complete (`:72-74`), returns a no-op if the commit bit is already set (`:75-77`), applies the proportional field effect only for the six C-owned ops (`isZoneCommittableOp`, `:82-84,25-40`), emits exactly one `ZONE_COMPLETE` event (`:85-89`), and returns the order with the bit stamped (`:92`).
- For non-committable (D/E-gated) ops it only stamps the bit and emits the event - no agronomic effect - as documented.
- The caller runs it once per newly completed zone in zone order (`src/farmbench/engine/scheduler/index.ts:1130-1168`), using `newlyCompletedZones(order, advanced)` which diffs the pre/post order snapshots (`src/farmbench/engine/scheduler/work-orders.ts:1354-1365`).
- `commitZone` is idempotent: an already-committed zone returns the identical order reference (`work-orders.ts:1367-1384`).

## What is broken or missing

- **`FB-06-01` (High): inventory written by the zone commit is discarded at the end of the tick.** In the dispatch loop, `zoneFieldState = applyZoneDECommit(...)` (`src/farmbench/engine/scheduler/index.ts:1153-1165`); at the end of `runScheduler` the state is reconciled as `{...zoneFieldState, inventory: seedState.inventory, ...}` (`:1488-1513`). `seedState` is only ever the pre-loop state updated by seed consumption (`:706,1424-1447`), never `zoneFieldState`. Any inventory minted by a zone commit - e.g. the harvest crop lot and straw-bedding lot appended in `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:1150-1215`) - is therefore overwritten. The zoned crop-completion settlement is skipped for zoned D/E orders (`scheduler/index.ts:2576-2590`), and `applyFieldOperationCompletion` returns unchanged for harvest (`src/farmbench/engine/crop-operations.ts:1645-1656`), so nothing re-mints the lots later in the tick.
- The caller also ignores `result.order` and re-runs `commitZone` itself (`scheduler/index.ts:1143-1145`), which is idempotent today but duplicates the authority.

## How to fix

- Reconcile inventories instead of overwriting: apply the seed-consumption delta to `zoneFieldState.inventory`, or carry `zoneFieldState` forward as the base for later seed consumption (`seedState = zoneFieldState` after each zone commit) so there is one evolving state.
- Use `result.order` from `applyZoneCompletion` rather than re-committing.
- Add a regression test through `runScheduler` (not `applyZoneDECommit` directly) asserting the harvested lot exists after a zoned harvest tick.

## Evidence

- `src/farmbench/engine/scheduler/index.ts:706,1130-1168,1424-1447,1488-1513,2576-2590`; `src/farmbench/engine/scheduler/zone-commit.ts:66-96`; `src/farmbench/engine/scheduler/work-orders.ts:1354-1384`; `src/farmbench/engine/crop-zone-commit.ts:1150-1215`; `src/farmbench/engine/crop-operations.ts:1645-1656`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Runtime: not re-probed - this is a source trace, and it is the highest-value thing to confirm with a fixed-seed dispatcher probe when probes are allowed.
