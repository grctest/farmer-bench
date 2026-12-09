# Findings and fixes — flowering-heat-shatter farmer

Severity-ranked with exact file/symbol fixes. Static read only
(`verification.md`).

Tally: **Critical 0 · High 2 · Medium 2 · Low 2** (6 findings). Enhanced tally: Critical 0 · High 2 · Medium 1 · Low 3 (F-04 regraded Low; no new findings).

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
- **Re-verified:** `agronomy.ts:1784-1823` still gates on `heatGroup !== undefined && stage === 'flowering'`; `crop-zones.ts:1473-1511` still returns `undefined` for potato, sugar beet, rye, dry bean and alfalfa (source-verified). Line drift only (`1795-1809` is now `1795-1822`).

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
- **Re-verified:** `calibrated-weather.ts:349-362` (`heat_dome`, `aspirational: true`) vs `events.ts:529-531` (`HEAT_DOME_TRIGGER_TEMP_C = 32`, `HEAT_DOME_REQUIRED_HOT_DAYS = 1`), consumed at `agronomy.ts:1791-1816` and `:1902-1912` (source-verified mechanism; seed reachability remains runtime-not-probed).
- **Collision:** the same global constants gate crop heat-kill; `heat-dome-extreme/H-01` proposes raising `HEAT_DOME_REQUIRED_HOT_DAYS` to 5. Applying that alone would also change flowering heat-kill here, so the two concepts must be split (see `_synthesis/02-cross-report-conflicts.md` §1).

## F-03 · Medium · Heat loss diluted inside the compounded thermal channel

- **Where:** `src/farmbench/engine/agronomy.ts` lines 2013-2024.
- **What:** `thermalQuality * ... * floweringHeatFactor`, then
  `1 - (1 - that) * compoundFactor`. The heat loss is scaled by `compoundFactor`
  and mixed with frost/graded-frost, so it is neither independent nor fully
  applied.
- **Fix:** apply flowering heat as a separate multiplicative yield term at
  settlement, outside the compound.
- **Test:** with all other channels = 1, factor = 0.8 must yield exactly 0.8.
- **Re-verified:** `agronomy.ts:2013-2024` still computes `1 - (1 - thermalQuality * frostSurvivalFactor * gradedFrostFactor * floweringHeatFactor) * compoundFactor` (source-verified; line refs unchanged).

## F-04 · Medium -> Low · Shatter is moisture/delay driven, not dryness driven; one generic curve

- **Where:** `src/farmbench/engine/timing-curves.ts#shatterLossFactor` and
  `src/farmbench/engine/crop-completion-harvest.ts` lines 588-608.
- **What:** the loss depends on harvest moisture and days delayed, with the same
  coefficients for all non-soybean crops; late dryness only enters via drydown.
  No pre-harvest risk projection is exposed.
- **Re-verified:** `timing-curves.ts:720-734` and `crop-completion-harvest.ts:588-602` still branch soybean to its calibrated curve and every other crop to the shared `shatterLossFactor` (source-verified).
- **Correction (why Low):** the "no pre-harvest risk projection" claim is stale for the high-shatter crops: canola and dry bean now have crop-specific exposure curves (`crop-quality.ts:2070-2099`) published as alerts with enabling tools (`observe-alerts.ts:1325-1357`). The surviving generality gap is the shared coefficient for corn/small grains, whose shatter is minor. Note that dryness does enter the curve directly through harvest moisture (`dryness = max(0, 20 - moisturePct) / 20`), so "not dryness driven" means "no weather-driven projection", not "moisture ignored".
- **Fix:** add per-crop shatter profiles and publish a standing-crop shatter risk from moisture, days past maturity and wind.
- **Test:** canola vs corn at the same moisture/delay differ in loss.

## F-05 · Low · Raw air temperature and night-only hot-day counting

- **Where:** `src/farmbench/engine/agronomy.ts` lines 1799-1808.
- **What:** uses `localWeather.tMaxC` (not canopy/anthesis temperature) and
  increments `floweringHotDays` only at night.
- **Fix:** apply a canopy offset and evaluate every tick, or document the
  approximation.
- **Re-verified:** `agronomy.ts:1795-1809` still reads `localWeather.tMaxC` and increments `floweringHotDays` only when `context.completedClock.phase === 'night'` (source-verified). Perception is partly improved elsewhere: `observe-alerts.ts:1238` publishes the flowering hot-day alert and the canola/bean shatter alerts exist (`:1325-1357`).

## F-06 · Low · `floweringHeatFactor` wrapper hard-codes corn

- **Where:** `src/farmbench/engine/timing-curves.ts#floweringHeatFactor`
  (lines 275-287).
- **What:** delegates to `floweringHeatYieldFactor('corn', ...)` regardless of
  the crop; a caller using it for another crop silently gets corn rules.
- **Fix:** take the crop id, or mark it corn-only and rename.
- **Re-verified:** `timing-curves.ts:275-287` unchanged (source-verified). Grep finds no production caller outside the module, so the risk is latent rather than live.

---

## Enhancement pass summary

- Confirmed: F-01, F-02 (mechanism; seed reachability needs-runtime), F-03, F-05, F-06 (5)
- Corrected: F-04 (Medium -> Low; pre-harvest projection now exists for canola/dry bean) (1)
- Invalidated: none (0)
- New: none (0)
- Collision: F-02 shares the `HEAT_DOME_REQUIRED_HOT_DAYS` constant with `heat-dome-extreme/H-01`; fixes must be coordinated, not applied independently.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-01 | High | OPEN | `floweringHeatGroup` (`crop-zones.ts:1570-1608`) still returns undefined for potato, sugar beet, rye, dry bean and alfalfa, and `agronomy.ts:1812-1814` still gates on the coarse `flowering` stage; `FIX-HEAT-SPLIT` does not cover band or coverage. |
| F-02 | High | OPEN | `FIX-HEAT-SPLIT` set `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (`events.ts:536`), but the live 32 °C trigger still differs from the declared 35 °C band and `heat_dome` remains `aspirational: true` (`calibrated-weather.ts:349-362`); seed reachability still needs a run. |
| F-03 | Medium | OPEN | Heat is still applied inside the compound at `agronomy.ts:2031-2042`; no register fix. |
| F-04 | Low | OPEN | Non-soybean crops still share `shatterLossFactor` (`timing-curves.ts:719-734`, `crop-completion-harvest.ts:588-602`); no register fix. |
| F-05 | Low | OPEN | `agronomy.ts:1816-1818` still uses `localWeather.tMaxC` and increments `floweringHotDays` only at night; no register fix. |
| F-06 | Low | OPEN | `floweringHeatFactor` still hard-codes corn (`timing-curves.ts:275-287`) and has no production caller; no register fix. |
<!-- closure-pass:end -->
