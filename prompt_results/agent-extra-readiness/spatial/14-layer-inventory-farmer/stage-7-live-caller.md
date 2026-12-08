# Stage 7 - Live caller

Find live callers of the layer inventory; are any layers declared but never advanced or read?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `applyGridTickToState` |
| Handler | `updateDirtyChunks`, `closeNightChunks`, `advanceReservedKernels` |
| Engine mutation | moisture (written), sprayDeposit, damage01 every tick; N/P/K, `compaction01` and `organicMatterPct` read only (NEW-01, NEW-02); reserved layers opt-in |
| Scheduler/Night caller | agronomy tail (`agronomy.ts:2208`) |
| Persisted state/invariants | all layers persisted regardless |
| Observation/alert | only moisture values exposed |
| Ledger/NAV | qDay from accumulators |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1056), reserved branch (line 807) |
| Evidence class | source-verified |

## Trace

Live callers: `applyGridTickToState` (alloc/advance/close), `snapshotFieldGrid`/`restoreFieldGrid` (persistence), `gridLiveChecksum`/`encodeFieldDelta` (observability/persistence), and `gridMemoryBytes`. Layers actually advanced on the default path: `moistureMm`, `sprayDeposit`, `damage01`. Layers read but never written: `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `compaction01`, `organicMatterPct` (NEW-01, NEW-02). `ph` is neither read nor written. Layers only touched by the opt-in reserved kernel: `emergence01`, `gddAccum`, `weedSeedbank01`, six `q*`. They are declared and persisted but not advanced by default (LI-2, documented).

Correction (enhancement pass): the original matrix said "N/P/K, moisture, compaction (read) ... mutation". Only moisture, `sprayDeposit` and `damage01` are mutated by the default tick (`grid-tick.ts:718`, `:790`, `:794`); N/P/K are inputs to `nutrientCellTick` whose uptake is discarded (`grid-tick.ts:738-765`).

Result: **partially functional** - reserved layers inactive by default; N/P/K and the static soil rasters are not advanced.
