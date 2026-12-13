# Stage 5 — Live callers

Question: find every live caller of `burnFactorsForSoil` and `spatialNutrientSprayThresholdTable`; are they reached from a tool-driven work order or only from tests and benches?

## burnFactorsForSoil

| Caller | Chain | Live? |
| --- | --- | --- |
| `src/farmbench/engine/crop-nutrients.ts:287` (`applyCropNutrientUptake`) | agronomy scalar crop tick → `runTick` → `endPhase` | Yes, for whole-field stands |
| `src/farmbench/engine/spatial/kernels.ts:155` (`nutrientCellTick`) | `updateDirtyChunks` → `applyGridTickToState` → agronomy system (`agronomy.ts:2219`) → `runTick` | Yes, for grid fields |
| `tests/unit/engine/p1-spatial-realism.test.ts`, `tests/unit/engine/spatial-nutrients-spray-health.test.ts` | test only | n/a |

Both live callers are reached from a tick. The missing link is not the caller but the input: the grid caller's N/P/K rasters are never credited by a fertilizer work order, and its spray deposit raster is never credited by a spray work order.

## spatialNutrientSprayThresholdTable

| Caller | Live? |
| --- | --- |
| none in `src/`, `scripts/` | No |
| `tests/unit/engine/spatial-nutrients-spray-health.test.ts` | test only |

## Related helpers named by the docs

| Helper | Live caller |
| --- | --- |
| `applyFertilizerToZones` | `crop-zone-commit.ts:1392` ← `applyZoneDECommit` ← `runScheduler` (`scheduler/index.ts:1157,2586`) |
| `applySprayToZones` | `crop-zone-commit.ts:1424` (same chain) |
| `applyManureToZones` | `crop-zone-commit.ts:191` (`applyPenManureZoneSpread`) |
| `applyLimeToZones` | `crop-zone-commit.ts:1355` (same chain) |
| `coverageCappedRate` | inside the three zone appliers only |
| `qDayRollup` | `grid-tick.ts:1070` (Night close) |
| `qDayForCell` | **none** |
| `applyCropNutrientUptakeToCell` | **none** |
| `sprayDamageForDeposit` | `crop-operations.ts:1168` (legacy field spray) and `sprayOutcomeForCell` (`spatial-nutrients-spray-health.ts:741`) |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:1692,1701` (`applySpilloverProducer`) |
| `bufferMaskBlocked` | **none** (tests only) |

## Assessment

The burn-threshold helpers are called from live ticks, but the application helpers that should feed them are isolated in the zone-commit path whose outputs do not flow back to the grid or to field-level quality. Three documented helpers (`spatialNutrientSprayThresholdTable`, `qDayForCell`, `applyCropNutrientUptakeToCell`) and one safety helper (`bufferMaskBlocked`) have no live caller.

Runtime behavior: **not re-probed**.
