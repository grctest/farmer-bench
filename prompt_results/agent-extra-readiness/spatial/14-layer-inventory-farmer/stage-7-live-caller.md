# Stage 7 - Live caller

Find live callers of the layer inventory; are any layers declared but never advanced or read?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | `applyGridTickToState` |
| Handler | `updateDirtyChunks`, `closeNightChunks`, `advanceReservedKernels` |
| Engine mutation | N/P/K, moisture, compaction (read), sprayDeposit, damage01 every tick; reserved layers opt-in |
| Scheduler/Night caller | agronomy tail (`agronomy.ts:2208`) |
| Persisted state/invariants | all layers persisted regardless |
| Observation/alert | only moisture values exposed |
| Ledger/NAV | qDay from accumulators |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1056), reserved branch (line 807) |
| Evidence class | source-verified |

## Trace

Live callers: `applyGridTickToState` (alloc/advance/close), `snapshotFieldGrid`/`restoreFieldGrid` (persistence), `gridLiveChecksum`/`encodeFieldDelta` (observability/persistence), and `gridMemoryBytes`. Layers actually advanced/read on the default path: `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `moistureMm`, `compaction01`, `organicMatterPct` (read), `sprayDeposit`, `damage01`. Layers only touched by the opt-in reserved kernel: `ph` (never), `emergence01`, `gddAccum`, `weedSeedbank01`, six `q*`. They are declared and persisted but not advanced by default (LI-2, documented).

Result: **partially functional** - reserved layers inactive by default.
