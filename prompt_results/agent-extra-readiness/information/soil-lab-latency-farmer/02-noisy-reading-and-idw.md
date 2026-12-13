# Stages 4-5 — Noisy reading, IDW, credit timing

## Stage 4: do `interpolateSoilTestIdw` and sampling conditions change the reported value?

**Sampling conditions: yes, for analytes.** `createSoilTestRecord` calls
`assessSoilTestSamplingConditions`; any warning sets `uncertaintyMultiplier = 2`
(`soil-test.ts:37`, `SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER`). `measureComposite` then
doubles the *sampling* CV of every nutrient and the pH sampling standard deviation
(`soil-test.ts:measureComposite`, `applyNutrientError`); lab CVs are unchanged. Since the
seed and phase are fixed, a different multiplier changes the realized value, so the reading
responds to conditions.

Condition sources (`field-work-advisory.ts:291-359`): completed fertilize work orders,
manure application records, field soil water/saturation, and the prior seven days of seeded
weather. All are state-derived; none comes from scouting.

**IDW: live for precision grid only.** `get_soil_report` builds the 5×5 IDW raster only when
the result is available and `samplingMode === 'precision_grid'`, excluding invalidated
analytes (`tools/registry/observe.ts:960-975`). `interpolateSoilTestIdw`
(`engine/soil-test.ts:~700-770`) inverse-distance-weights composite values at grid points,
validates locations and bounds, and returns `undefined` per analyte when no located sample
exists. Standard sampling has no locations, so no raster.

## Stage 5: is `soilTestNitrateCredit` applied only after the result is available?

**For the soil-state application: yes.** `settleSoilTestNitrateCredits` returns each test
untouched until `soilTestResultAvailable` is true, then computes the credit, applies
`min(creditedKgHa, measured − current soil nitrate)` to the field's nitrate pool, and stamps
`nitrateCreditSettlement` (`soil-test.ts:527-575`). `assertSoilTestRecord` rejects a
settlement dated before `availableAt` (`soil-test.ts:660-670`). The Night system
`settleStripTrialsNight` calls it every night (`engine/strip-trials.ts:326-334`).

**For display/recommendation reads: yes at every in-repo caller** (see 01).

## Defect: the waterlogging warning is unreachable

`assessSoilTestSamplingConditions` flags nitrate as invalid when water-filled pore space
(WFPS) > 0.9 (`SOIL_TEST...`, `soil-test.ts:assessSoilTestSamplingConditions`). The live
caller passes `waterContentFraction = soil.waterMm / 1000` and
`saturationFraction = soil.saturation` (`field-work-advisory.ts:355-356`), so
WFPS = waterMm / (1000 × saturation). Soil invariants cap `waterMm` at `fieldCapacityMm`
(`engine/soil.ts:250-260`), and field capacity divided by saturation-water (saturation ×
1000) is 0.46-0.58 for every texture (`CAPACITY` at `soil.ts:159-166`, `SOIL_NITROGEN_BASELINES`
saturation at `soil.ts:99-145`). WFPS can therefore never exceed ~0.58, so the > 0.9
waterlogging branch can never fire in a real run. The other two branches (recent
fertilizer/manure, > 50 mm rain in 7 days) are reachable.

**Fix:** use the pre-drain/ponded water-filled pore space the soil model already tracks
(`SoilWaterUpdate.preDrainWaterFilledPoreSpace`, `soil.ts:60-99`) or compare against a
field-capacity-relative threshold (e.g. WFPS > 0.9 × fieldCapacity/saturationWater), and add
a unit test that a saturated field produces the warning. See L1.

**Runtime not re-probed.**
