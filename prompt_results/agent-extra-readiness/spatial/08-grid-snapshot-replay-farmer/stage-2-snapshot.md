# Stage 2 — Snapshot

Question: drive `snapshotFieldGrid`; does it produce a checksummed record for the field's live grid world?

## Source evidence

`snapshotFieldGrid(seed, fieldId, world?)` (`src/farmbench/engine/spatial/grid-tick.ts:1465-1483`):

1. Looks up the live entry by `seed::fieldId` in the world store; throws `RangeError('no live grid for ...')` if absent.
2. `snapshotGrid(entry.field, entry.dirty)` (`src/farmbench/engine/spatial/io.ts#snapshotGrid`) copies every layer in `LAYER_NAMES`, `tickWeight`, `tickWeightThermal`, `runningDayQ` per channel, `qDay`, dirty bits, soil bounds and computes the legacy FNV checksum over the layers with `hashCells`.
3. Adds `thermalUnweighted`, `thermalCount` and `lastNightClosed`.

The record type extends `GridSnapshot` with those arrays (`GridTickSnapshot`, `grid-tick.ts:1430-1452`), and `GridSnapshotRecord` pairs it with the seed (`:1455-1458`).

Live caller: `snapshotSessionGrid` (`src/farmbench/runner/session-commit.ts:26-44`) iterates `session.gridWorld.store.values()` and calls it per entry; `commitSessionPhase` passes it as a lazy callback to `store.commitPhase`.

## What is missing

- Fields whose grid was never allocated in this session have no store entry and therefore no record. On replay they reallocate from field soil with the same seed, which is deterministic but is not a restored snapshot.
- `snapshotFieldGrid` captures the whole raster, not just dirty chunks; combined with the delta encoding in the persistence layer this duplicates data (stage 4/5).

## Assessment

Snapshot is a real, checksummed record from the live world, reached from a real phase commit. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
