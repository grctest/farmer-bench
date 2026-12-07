# Verification - soil-texture water physics farmer

Method: static trace of the public tool surface and engine symbols in the current `src/` tree, plus the non-test `lat.md` docs. No live model provider was invoked and the season was not executed (the run would require the `bash` tool, which this audit is constrained not to use). Each finding cites a file and symbol that can be re-checked by grep/read.

## Re-checkable claims

- Texture properties: `createSoil` (`src/farmbench/engine/soil.ts:191`), `fieldCapacityMmForTexture` (`:265`), `wiltingPointMmForTexture` (`:270`), `hydraulicConductivityMmPerHour` (`:275`), `infiltrationCapacityMm` (`:294`).
- Texture-limited infiltration live: `updateSoilWithFlux` (`soil.ts:518`) with `hours: 6` at `src/farmbench/engine/agronomy-field-weather.ts:325`; flat fallback `?? 50` at `soil.ts:535`.
- Stress split: `waterStress` (`soil.ts:667`) used at `automation.ts:544`, `observability.ts:874`, `agronomy.ts:1942`; settlement uses `etDeficitYieldFactor` per `lat.md/crops.md`.
- Observation: texture fields at `src/farmbench/engine/observe-views.ts:2244-2260` (no evidence status).

## Not verified dynamically

- Profit difference between two textures on `--seed 1`. Requires running the season; recommended as a follow-up counterfactual (stage 5).
