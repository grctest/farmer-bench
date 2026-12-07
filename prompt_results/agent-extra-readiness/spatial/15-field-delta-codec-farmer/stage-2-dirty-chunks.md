# Stage 2 - Dirty chunks

Does a tick mark the correct 2D grid chunks dirty for each layer?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `DirtyChunks` per field entry |
| Handler | `entry.dirty.mark` / `markAll` / `clear` |
| Engine mutation | dirty bitset only |
| Scheduler/Night caller | `applyGridTickToState` marks on work/rain/hail, clears at Night |
| Persisted state/invariants | dirty bits ride in the snapshot |
| Observation/alert | `dirtyBefore`, `dirtyClosed`, `dirtyChunkIds` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (lines 1192-1211), `src/farmbench/engine/spatial/grid.ts#DirtyChunks` |
| Evidence class | source-verified |

## Trace

M/A/E ticks mark chunks from work-order coverage (`coverageDirtyChunks`), full-field on rain or hail, and `markAll` at alloc (`grid-tick.ts:1192-1211`, `:463`). Night closes and clears each dirty chunk (`grid-tick.ts:985`). The dirty bitset is 2D-chunk indexed (`grid.chunks` from `gridGeometryFor`), and is snapshotted/restored verbatim (`io.ts:108`, `:172-173`). `encodeFieldDelta`/`encodeRecordFieldDelta` consume `dirtyList()` in sorted order.

Result: **functional**.
