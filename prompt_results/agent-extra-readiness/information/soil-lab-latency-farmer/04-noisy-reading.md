# Stage 4 — Noisy reading

Question: do `interpolateSoilTestIdw` and sampling conditions change the reported value?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing`: sampling is pinned at 15 cm / 15 cores (7 / grid); `assessSoilTestSamplingConditions` flags fertilizer or manure within 28 days (voiding all analytes), water-filled pore space above 0.9 (voiding nitrate) and >50 mm rain in 7 days (voiding nitrate), and doubles uncertainty via `SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER`; `interpolateSoilTestIdw` builds the raster.

## Live caller chain

- `soil_test` → `createSoilTestRecord` (`field-work.ts` line 1155) → `assessSoilTestSamplingConditions` (`soil-test.ts` line 378, implementation lines 258–315) → `uncertaintyMultiplier` (lines 383–384) → `measureComposite` (lines 404–415, implementation 778–891).
- `measureComposite` applies the multiplier to the pH sampling normal draw (lines 815–816) and to every analyte's sampling lognormal via `applyNutrientError` (lines 903–909); lab error is unscaled. All draws use the registered `agronomy.soil_test` stream keyed by seed/day/phase/analyte index (lines 806–826, 920–937). So two tests differ deterministically by seed, day and test id.
- `get_soil_report` (`observe.ts` lines 905–1138) is the **only** live caller of `interpolateSoilTestIdw`: lines 959–977, gated by `resultAvailable && test.samplingMode === 'precision_grid'`, passing `invalidatedAnalytes` as `excludedAnalytes`. `interpolateSoilTestIdw` (soil-test.ts lines 588–651) validates locations and finite analytes, and skips excluded keys at lines 640–643, so voided analytes never appear in the raster.
- Condition derivation: `field-work-advisory.ts#soilTestSamplingConditions` (lines 291–360) reads completed `fertilize` work orders with `effectData.kind === 'fertilize_soil'` (lines 318–339), manure application records (lines 340–351), `soil.waterMm / soil.saturation` as water content / saturation (lines 355–356) and seven-day `fieldWeather` precipitation (lines 299–317).

## What works (source-verified)

- Reachable conditions genuinely change the reading: a recent fertilizer/manure application invalidates `all`, waterlogging or heavy rain invalidates `nitrateNitrogenPpm`, and any warning doubles the sampling error multiplier. The `get_soil_report` payload exposes `warnings`, `invalidatedAnalytes`, `uncertaintyMultiplier`, `decisionValidity` and `samplingConditions` for both pending and completed tests (observe.ts lines 983–1013, 1019–1022).
- The IDW surface is bounded (5×5, rows×columns ≤ 10,000), excludes voided analytes, and is published only for completed precision-grid tests.

## What is broken or missing

- **F1 (unreachable documented trigger) — waterlogging can never fire on the live path.** `assessSoilTestSamplingConditions` requires `waterFilledPoreSpace > 0.9` (soil-test.ts lines 286–299). The only live producer, `field-work-advisory.ts#soilTestSamplingConditions`, computes it as `soil.waterMm / 1000 / soil.saturation` (lines 355–356) from the **persistent** `field.soil`. That water is clamped to `fieldCapacityMm` (`soil.ts#applySoilWaterFlux` lines 566–569) and `assertSoilState` forbids `waterMm > fieldCapacityMm` (`soil.ts` line 258); also `saturation > fieldCapacityMm / 1000` (`soil.ts` line 1166). Catalog maxima are therefore: sand 120/240 = 0.50, sandy loam 120/260 = 0.46, loam 200/400 = 0.50, silt loam 200/400 = 0.50, clay loam 260/450 = 0.58, clay 260/510 = 0.51 (`soil.ts#SOIL_NITROGEN_BASELINES` lines 103–146 and `#CAPACITY` lines 159–166). Pre-drain/ponding WFPS used by denitrification (`soil.ts#preDrainWaterFilledPoreSpace`, lines 374–383) is **not** passed to the soil-test derivation. Caller-supplied `waterFilledPoreSpace` is validated but ignored by `soil_test` (`field-work.ts` lines 1131–1147, 1355–1357). So the documented nitrate-voiding waterlogging branch has no reachable public trigger.
- **F2 — `scout_field_visit` cannot vary the reading's sampling conditions.** `scout_field_visit` (`info-economy.ts#infoEconomyToolEntries`, lines 625–786) only posts cash/owner hours and appends a scouting record to `info.scoutingHistory` and `field.scoutingHistory` via `info-records.ts#appendFieldScoutingObservation` (lines 92–104). It does not mutate `field.soil` (water/nitrate), completed work orders or manure records — the exact inputs `field-work-advisory.ts#soilTestSamplingConditions` reads. Its `focus` argument is not a sampling-condition input. At a fixed seed and day, changing scouting focus cannot change the derived conditions or the reported reading. The prompt's prescribed `--seed 1` probe ("differing `scout_field_visit` sampling conditions must visibly change the reported reading") is therefore not executable against the public surface.
- **F3 (opening week) — heavy-rain invalidation is skipped for days 1–7** because `assessSoilTestSamplingConditions` requires `precipitationHistoryDays === 7` (lines 301–313) while the producer clamps the history to `currentAbsoluteDay` (`field-work-advisory.ts` lines 298, 358).
- Standard mode has no per-composite location, so there is no IDW surface for standard tests (by design; `createSoilTestRecord` lines 370–377).

No runtime probe was run; the waterlogging reachability conclusion is arithmetic over current source constants, not a runtime observation.
