# Stage 2 - Allocation

Does grid allocation create a typed array for every name in the layer list, not just moisture?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `ensureFieldGrid` |
| Handler | `allocFieldGrid` |
| Engine mutation | allocates `Float32Array(grid.cells)` per layer |
| Scheduler/Night caller | `applyGridTickToState` -> `ensureFieldGrid` |
| Persisted state/invariants | array length equals `grid.cells` |
| Observation/alert | `gridMemoryBytes` sums all arrays |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` (line 101), `#LAYER_NAMES` (line 40) |
| Evidence class | source-verified |

## Trace

`LAYER_NAMES` is the authoritative allocation list (line 40). `allocFieldGrid` loops `for (const name of LAYER_NAMES) layers[name] = new Float32Array(grid.cells)` (`layers.ts:110-112`), fills soil-derived layers, allocates both weight arrays, all `QUALITY_CHANNELS` accumulators, and `qDay`. `gridMemoryBytes` (line 354) sums every layer, both weights, all channels and qDay. No declared layer is skipped.

Result: **functional**.
