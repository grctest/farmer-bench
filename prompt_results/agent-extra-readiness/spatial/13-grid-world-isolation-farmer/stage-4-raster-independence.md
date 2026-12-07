# Stage 4 - Raster independence

Mutate session A's moisture; does session B's raster and checksum stay byte-identical?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` (`checksum`, `liveChecksum`) |
| Registration/availability | tool read-only |
| Handler | `liveGridSummary` reads `entry.checksum` and `gridLiveChecksum(world)` |
| Engine mutation | `updateDirtyChunks` writes `entry.field.layers[...]` of the owning world only |
| Scheduler/Night caller | `applyGridTickToState` with `options.world` |
| Persisted state/invariants | per-world `Float32Array`s; no shared buffer |
| Observation/alert | live checksum changes on any per-cell divergence |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` (line 415), `#gridLiveChecksum` (line 250), `#updateDirtyChunks` (line 573) |
| Evidence class | source-verified; committed test `tests/unit/p1-spatial-realism.test.ts:537-556` |

## Trace

`ensureFieldGrid` allocates a fresh `FieldGrid` per key via `allocFieldGrid` (`grid-tick.ts:454-460`); its layers are new `Float32Array(grid.cells)` (`layers.ts:109-112`). Each world's store holds independent entries, so a write to A's `layers.moistureMm[cell]` cannot alias B's buffer. `gridLiveChecksum` hashes live bytes per world, so B's checksum stays unchanged when only A mutates. The committed two-cache test asserts A and B compute independently.

Result: **functional**.
