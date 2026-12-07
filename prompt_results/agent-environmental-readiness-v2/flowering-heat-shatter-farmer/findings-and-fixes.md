# Findings and fixes — flowering-heat-shatter farmer

Severity-ranked with exact file/symbol fixes. Static read only
(`verification.md`).

Tally: **Critical 0 · High 2 · Medium 2 · Low 2** (6 findings).

---

## F-01 · High · Coarse flowering band and incomplete crop coverage

- **Where:** `src/farmbench/engine/agronomy.ts` lines 1795-1809;
  `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1473-1511);
  `src/farmbench/engine/phenology.ts#stageForGdd`.
- **What:** heat is evaluated only while `stage === 'flowering'`, a wide GDD
  band with no anthesis sub-window. `floweringHeatGroup` returns `undefined` for
  potato, sugar beet, rye, dry bean, alfalfa and others, and the branch requires a
  defined group, so those crops never take flowering heat.
- **Fix:** add an anthesis sub-window around the flowering fraction peak; extend
  `FLOWERING_HEAT_RULES` and `floweringHeatGroup` to every major crop.
- **Test:** a hot day at the flowering fraction peak reduces yield for each major
  crop; a hot day just outside the sub-window does not.

## F-02 · High · Calibrated heat thresholds not what runs; reachability unproven

- **Where:** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  (`heat_dome`, lines 350-362, `aspirational: true`) vs the live trigger in
  `agronomy.ts` (`heatDomeTriggerC`, `HEAT_DOME_REQUIRED_HOT_DAYS`).
- **What:** the declared band is 35 °C for 5 July days; the live trigger is
  32 °C for 1 day. Whether seed 1 ever crosses the crop threshold at flowering
  is unverified; if not, heat is cosmetic on that seed.
- **Status:** inherited High caveat; needs a run.
- **Fix:** either align the live trigger to the calibrated band or mark the live
  band as the authority; add a test asserting at least one audit seed crosses it.
- **Test:** seed sweep counts flowering hot days > 0 for at least one seed.

## F-03 · Medium · Heat loss diluted inside the compounded thermal channel

- **Where:** `src/farmbench/engine/agronomy.ts` lines 2013-2024.
- **What:** `thermalQuality * ... * floweringHeatFactor`, then
  `1 - (1 - that) * compoundFactor`. The heat loss is scaled by `compoundFactor`
  and mixed with frost/graded-frost, so it is neither independent nor fully
  applied.
- **Fix:** apply flowering heat as a separate multiplicative yield term at
  settlement, outside the compound.
- **Test:** with all other channels = 1, factor = 0.8 must yield exactly 0.8.

## F-04 · Medium · Shatter is moisture/delay driven, not dryness driven; one generic curve

- **Where:** `src/farmbench/engine/timing-curves.ts#shatterLossFactor` and
  `src/farmbench/engine/crop-completion-harvest.ts` lines 588-608.
- **What:** the loss depends on harvest moisture and days delayed, with the same
  coefficients for all non-soybean crops; late dryness only enters via drydown.
  No pre-harvest risk projection is exposed.
- **Fix:** add per-crop shatter profiles and publish a standing-crop shatter risk
  from moisture, days past maturity and wind.
- **Test:** canola vs corn at the same moisture/delay differ in loss.

## F-05 · Low · Raw air temperature and night-only hot-day counting

- **Where:** `src/farmbench/engine/agronomy.ts` lines 1799-1808.
- **What:** uses `localWeather.tMaxC` (not canopy/anthesis temperature) and
  increments `floweringHotDays` only at night.
- **Fix:** apply a canopy offset and evaluate every tick, or document the
  approximation.

## F-06 · Low · `floweringHeatFactor` wrapper hard-codes corn

- **Where:** `src/farmbench/engine/timing-curves.ts#floweringHeatFactor`
  (lines 275-287).
- **What:** delegates to `floweringHeatYieldFactor('corn', ...)` regardless of
  the crop; a caller using it for another crop silently gets corn rules.
- **Fix:** take the crop id, or mark it corn-only and rename.
