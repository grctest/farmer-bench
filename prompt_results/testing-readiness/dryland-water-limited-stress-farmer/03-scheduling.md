# 03 — Irrigation scheduling, energy, and stage weights

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/land-water.md#Irrigation timing`: volume limits and stage-weighted windows; energy cost matters.

## Observed implementation

- `src/farmbench/engine/water-rights.ts:492,508,1222` — `irrigationVolumeLitres` (depth→volume via `LITRES_PER_ACRE_MM`); `:518,1237` `irrigationEnergyCostCents`; `:270,465,1123` `wellCapacityMm(well, acres, droughtSeverity)`; `:557,585,1175` `irrigationStageWeight`; `:601,627,1180` `pivotUniformityFactor`.
- `src/farmbench/tools/registry/water-operations.ts:33` — `manage_water_ops` entry, including frost arm.
- `src/farmbench/engine/water-operations.ts:322-345` — `advanceWaterOpsNight` resolves due frost arms against actual daily weather, respecting an already-active guard so an older/weaker guard is not overwritten.
- `src/farmbench/engine/variable-irrigation.ts:138` — `setVariableIrrigation`.

## Assessment

Volume, energy, stage weighting and uniformity are all explicit functions in the cited file. No probe confirmed a stage-weighted schedule inside a binding annual cap.
