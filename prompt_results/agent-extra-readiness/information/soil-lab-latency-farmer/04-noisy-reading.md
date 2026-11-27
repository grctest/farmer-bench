# Stage 4 — Noisy reading

## Question

Do `interpolateSoilTestIdw` and sampling conditions actually change the reported value?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24`: sampling-condition uncertainty, composite noise and IDW interpolation deliver noisy — not instant — value.

## Evidence

- **Source-verified:** `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions:248-305` emits severe warnings for recent fertilizer/manure (<28d), waterlogging (>90% filled pore space) and >50 mm rain in 7 days; `createSoilTestRecord:368-374` turns any warning into `uncertaintyMultiplier:2` and `invalidatedAnalytes`; `measureComposite` (`:682+`) applies sampling/lab error with that multiplier. So the *engine mechanic* exists.
- **Source-verified:** `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw:512-575` builds a 5×5 raster from composite locations; its only live caller is `src/farmbench/tools/registry/observe.ts:909` inside `get_soil_report` (read-only surface).
- **Runtime-probed:** at seed 1 the flagged `samplingConditions` argument was ignored (`warnings:[]`, `uncertaintyMultiplier:1`); scouting variants produced the same stored conditions. The waterlogging gate at `:270-288` uses `waterFilledPoreSpace = waterContentFraction / saturationFraction`; `field-work-advisory.ts:247` supplies `waterMm/1000` (metres) against dimensionless `soil.saturation`, so probe value `0.14/0.4 = 0.35 < 0.9` — the warning cannot fire from production wiring.
- **Source-verified:** `precisionGridPrescription` (`field-work.ts:772`, `field-work-advisory.ts`) builds P/K prescriptions from composite ppm, not from `idwSurface`; the raster is diagnostic-only and absent for `standard` mode.

## Verdict

**Partially broken.** Composite noise is seeded and real, but the condition multiplier is unreachable from the tool surface and the IDW raster never changes a decision. Findings F1–F2 and F7 in [findings-and-fixes.md](findings-and-fixes.md).
