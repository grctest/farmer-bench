# Stage 4 — Noisy reading

## Question

Do `interpolateSoilTestIdw` and sampling conditions change the reported value?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:17` says sampling is "assessed by `assessSoilTestSamplingConditions`" and `interpolateSoilTestIdw` "builds a raster"; `soil-test.ts#SOIL_TEST_ERROR_MODEL:84-104` declares mean-preserving lognormal nutrient error whose field SD increases for flagged samples.

## What works

- Composite noise is real and seed-addressed: `measureComposite` adds normal pH error and `applyNutrientError` multiplies lognormal sampling/lab factors (`soil-test.ts:682-822`), with `uncertaintyMultiplier` scaling the sampling CV (`:807-813`). Direct engine probe `P2`: identical seed/day, clean vs flagged conditions → `uncertaintyMultiplier 1→2`, nitrate `14→13`, and `soilTestNitrateCredit` flips to `null` because nitrate is invalidated.
- `assessSoilTestSamplingConditions` produces structured warnings for recent fertilizer/manure, waterlogging, and >50 mm rain (`:246-297`), and `assertSoilTestRecord` cross-checks warnings against stored conditions (`:621-639, 917-948`).
- IDW is live and correctly gated: `get_soil_report` calls `interpolateSoilTestIdw` only when `resultAvailable && samplingMode==='precision_grid'` (`observe.ts:812-830`). `P2`: 16-grid composites → 25-point raster, `method:'inverse_distance_weighting'`, `power:2`, 5×5; `P1`: standard mode produced no `idwSurface`.
- `interpolateSoilTestIdw` rejects invalid geometry/composites and honours `excludedAnalytes` (`soil-test.ts:504-567`), so invalidated analytes are omitted from the raster.

## What is broken or missing for an AI agent

- **The noise the agent can actually generate is fixed.** Because conditions are state-derived and scouting is disconnected (Stage 1), `P2` showed the same `uncertaintyMultiplier:1` and the same analytes with or without nutrient/moisture scouting. The warning/raster mechanics are only reachable by hand-supplying conditions to the engine or by completing a real fertilizer work order before sampling.
- The 5×5 IDW surface is produced but never consumed by a decision: no tool reads `idwSurface` to set a prescription or N rate; `precisionGridPrescription` derives P/K zones from composite ppm (`field-work.ts:1317-1365`), not from the raster. The raster is diagnostic output only.
- The IDW surface is `undefined` for standard sampling (no composite locations), so an agent that cannot afford precision-grid sampling sees no raster at all even though the docs present IDW as part of soil testing.

## Fix

1. Land the Stage 1 fix (scout-declared conditions) so `uncertaintyMultiplier` and the raster actually move with the agent's sampling choices.
2. Have `precisionGridPrescription` consume the `idwSurface` (or expose a `get_soil_idw_prescription` tool) so the noisy raster can change a real per-zone rate rather than only appear in a report.
3. Return a coarse `idwSurface` for standard mode using field-centre locations, labelled lower fidelity, so the diagnostic is available at the base price.

## Evidence citations

`src/farmbench/engine/soil-test.ts#SOIL_TEST_ERROR_MODEL:84-104`, `#assessSoilTestSamplingConditions:246-297`, `#interpolateSoilTestIdw:503-567`, `#measureComposite:681-795`, `#applyNutrientError:797-822`; `src/farmbench/tools/registry/observe.ts:812-830`; `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1317-1365`; `P1`, `P2` fields `uncertaintyMultiplier`, `composite0`, `idwSurface.points`.
