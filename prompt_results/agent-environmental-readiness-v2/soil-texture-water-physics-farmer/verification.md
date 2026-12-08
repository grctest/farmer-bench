# Verification - soil-texture water physics farmer

Method: static trace of the public tool surface and engine symbols in the current `src/` tree, plus the non-test `lat.md` docs. No live model provider was invoked and the season was not executed (the run would require the `bash` tool, which this audit is constrained not to use). Each finding cites a file and symbol that can be re-checked by grep/read.

## Re-checkable claims

- Texture properties: `createSoil` (`src/farmbench/engine/soil.ts:191`), `fieldCapacityMmForTexture` (`:265`), `wiltingPointMmForTexture` (`:270`), `hydraulicConductivityMmPerHour` (`:275`), `infiltrationCapacityMm` (`:294`).
- Texture-limited infiltration live: `updateSoilWithFlux` (`soil.ts:518`) with `hours: 6` at `src/farmbench/engine/agronomy-field-weather.ts:325`; flat fallback `?? 50` at `soil.ts:535`.
- Stress split: `waterStress` (`soil.ts:667`) used at `automation.ts:544`, `observability.ts:874`, `agronomy.ts:1942`; settlement uses `etDeficitYieldFactor` per `lat.md/crops.md`.
- Observation: texture fields at `src/farmbench/engine/observe-views.ts:2244-2260` (no evidence status).

## Not verified dynamically

- Profit difference between two textures on `--seed 1`. Requires running the season; recommended as a follow-up counterfactual (stage 5).

## Enhancement pass

Re-verified every finding against current source with read/grep only (no bash, no runtime probe; runtime not re-probed).

Queries used:

- `read soil.ts:180-320, 325-465, 500-700` - `createSoil` (`:191`), capacity/wilting/conductivity/infiltration (`:265-299`), `fieldCapacityForTexture` aliases (`:476-490`), `updateSoilWithFlux` (`:518-659`), flat fallback (`:529-536`), `waterStress` (`:667-674`).
- `grep waterStress\(|etDeficitYieldFactor|waterStressKyDiagnostics` - `automation.ts:544`, `observability.ts:874,906`, `agronomy.ts:189,1942`, `yield.ts:308`.
- `read agronomy.ts:130-245` - `etWaterQualityFactor` composes `min(legacy, ET factor)` at `:175-180`; called at `:1939`.
- `read observability.ts:840-930` - Ky and ET fields published at `:902-929`.
- `read agronomy-field-weather.ts:318-330` - production flux passes `hours: 6`.
- `read water-rights.ts:805-915` - stage weights and `irrigationWindowAdvice`.
- `read observe-views.ts:2240-2300`; `read observe.ts:3255-3311` - texture fields and the field-level `evidenceStatus`.
- `grep organicMatterWaterRetentionBonusMm` - only `soil.ts:315` and its re-export `:488`.
- `grep updateSoilWithFlux\(` - only `agronomy-field-weather.ts:321` and `soil.ts:663`.

Evidence-class summary: all dispositions source-verified; none runtime-probed. The requested fixed-seed texture counterfactual was not run (no runtime probe authorized).
