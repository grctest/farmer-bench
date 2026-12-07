# Stage 6 - LOD estimate

Reconcile the estimate layer count with the actual allocation, noting the documented deliberate divergence.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `decideLOD` / `enforceLOD` before alloc |
| Handler | `GRID_ESTIMATE_LAYERS` |
| Engine mutation | none |
| Scheduler/Night caller | `ensureFieldGrid` -> `decideLOD` |
| Persisted state/invariants | estimate only; not persisted |
| Observation/alert | `GRID_LOD_DOWNGRADE` notice |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS` (line 151) |
| Evidence class | source-verified |

## Trace

`GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 = 18 + 6 + 3 = 27`. The actual arrays in a `FieldGrid` are 18 layers + `tickWeight` + `tickWeightThermal` + 6 `runningDayQ` + `qDay` = 27. The counts **match exactly**; the only divergence is in how bench prose counts "logical" layers (the comment at `grid-tick.ts:145-150` explains it). The estimate is used only for the pre-alloc LOD decision and memory check (`gridMemoryMBForEstimate`, line 1344), never for the persisted inventory.

Result: **functional** - reconciled, no finding.
