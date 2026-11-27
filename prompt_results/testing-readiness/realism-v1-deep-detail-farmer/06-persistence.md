# 06 — Grid snapshots and deltas

**Result: REACHABLE. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/spatial-realism.md#Grid snapshots`, `lat.md/persistence.md`: grid snapshots/deltas replay exactly; NAV comparable within the ruleset only.

## Observed implementation

- `src/farmbench/persistence/grid-snapshots.ts:35` — `persistGridSnapshots`; `:81` `readLatestGridSnapshots`; `:128` `gridSnapshotStatus`; `:163` `restoreGridSnapshotsForReplay`.
- `:18` — `GridDeltaSnapshotRecord extends GridSnapshotRecord`, so deltas are first-class.
- `:155-156` — `getGridStatus` re-exports `gridSnapshotStatus` as the public seam.
- `src/farmbench/engine/spatial/parallel/` and `spatial-internals.md` cover sharding/LOD/delta encoding; no missing module was found among the prompt's cited spatial files except `engine/zone-fanout.ts` (F-1).

## Assessment

Snapshot write/read/status/replay seams are present. No runtime replay of a grid delta was executed, so exact replay is source-verified only.
