# Stage 5 - Consequence

Does `compactionYieldFactor` and the cell infiltration modifier reach final yield and cash, with the same persisted value used by every reader?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Yield factor bounded | floor 0.75, `1 - compaction*0.6` | `src/farmbench/engine/soil-grading.ts:221-226` | source-verified |
| Harvest settlement fold | `soilGradingQualityFactor` at harvest | `src/farmbench/engine/crop-completion-harvest.ts:699-733` | source-verified |
| Same persisted value | reads `field.compaction`, `field.deepCompaction`, `field.rootingDepthCm` | `src/farmbench/engine/crop-completion-harvest.ts:701-707` | source-verified |
| Live WFPS at settlement | `dynamicWaterFilledPoreSpace(field.soil)` | `src/farmbench/engine/crop-completion-harvest.ts:731` | source-verified |
| Agronomy quality fold | `(1 - 0.2*compaction)` in physical quality | `src/farmbench/engine/agronomy.ts:1747-1749` | source-verified |
| Grid infiltration modifier | `infiltration *= 1 - 0.5*compaction01` | `src/farmbench/engine/spatial/kernels.ts:62-88` | source-verified |
| Grid cell reads layer | `compaction01: layers.compaction01[cellIndex]` | `src/farmbench/engine/spatial/grid-tick.ts:716` | source-verified |
| NAV bucket | signed compaction bucket in environmental quality | `lat.md/scoring.md:27`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | committed-artifact |

## Per-stage trace

- **Tool / schema:** consequence surfaces at `harvest` and through the grid tick; no new tool.
- **Registration / availability:** always on in the current ruleset (grid enabled by `SPATIAL_DEFAULTS`).
- **Handler:** `settleHarvest` path in `crop-completion-harvest.ts`; `applyGridTickToState` for the cell kernel.
- **Engine mutation:** harvest lot quality/value; grid moisture raster cells.
- **Scheduler / Night caller:** grid tick runs per phase tick; harvest is synchronous at order completion.
- **Persisted state / invariants:** lot `qualityIndex`/value and cell moisture; `compaction01` raster layer.
- **Observation / alert**: `get_field_status` publishes compaction and WFPS; harvest report carries `compactionAtHarvest` (`crop-completion-harvest.ts:1455-1457`).
- **Ledger / NAV:** sale proceeds settle cash; `environmentalQualityBreakdown` carries a signed compaction bucket into NAV.

## Notes

Every reader traces back to the same persisted `field.compaction`; the harvest reader additionally uses live WFPS, so the settlement path is not the static-saturation seam. The cell infiltration penalty is live in the grid tick. No divergence between writers and readers found.
