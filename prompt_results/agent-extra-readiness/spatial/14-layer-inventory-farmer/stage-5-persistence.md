# Stage 5 - Persistence

Take a snapshot; are all layers and channels written and restored byte-for-byte?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `GridSnapshot` v1 |
| Registration/availability | phase commits via `snapshotSessionGrid` |
| Handler | `snapshotGrid` / `restoreGrid` |
| Engine mutation | none (serialize/deserialize) |
| Scheduler/Night caller | `commitSessionPhase` -> `persistGridSnapshots` |
| Persisted state/invariants | `checksum` + `checksumV2` validated on restore |
| Observation/alert | throws `RangeError`/`PersistedDataError` on mismatch |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/io.ts#snapshotGrid` (line 83), `#restoreGrid` (line 125); `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (line 40) |
| Evidence class | source-verified |

## Trace

`snapshotGrid` copies every `LAYER_NAMES` raster, both weight arrays, all six `runningDayQ` channels, `qDay`, dirty bits, soil bounds, and computes `checksum` (raster hash) plus `checksumV2` (all arrays) (`io.ts:83-122`). `restoreGrid` rejects non-v1 records, validates `checksumV2`, allocates a fresh grid, copies every array after a length check, restores dirty bits, then rejects a legacy `checksum` mismatch (`io.ts:125-182`). `persistGridSnapshots` stores the canonical JSON plus a SHA-256 record hash; `readLatestGridSnapshots` re-verifies that hash (`grid-snapshots.ts:40-114`).

Result: **functional**.
