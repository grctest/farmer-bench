# Stage 02 - Site and soil: best and worst ground

**Verdict: Fully functional.** The soil, trafficability, stone, rotation and shared-pathogen machinery the prompt names is live and reaches the sunflower decision path. No finding in this stage; the hive-placement part of the prompt is audited in stage 05 (SUF-08).

## Claim under test

Sunflower performs best on well-drained, trafficable ground with adequate depth and pH sufficiency, and worst on waterlogged, crusted, compacted, shallow or stony ground with a poor microclimate. Rotation interval 2 is enforced through priced pressure, a preceding sunflower (or Sclerotinia-sharing dry bean) raises pathogen pressure, mulch residue credit reaches soil, and a hive option is shown.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Soil-class yield multiplier read by the crop path | Live | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` feeds `soilGradingQualityFactor` -> `yieldPotential` at planting and harvest (`src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`) | source-verified |
| pH sufficiency | Live | `src/farmbench/engine/soil.ts#phQualityFactor` multiplies `nutrientQuality` in `src/farmbench/engine/agronomy.ts` (daily quality sample) | source-verified |
| Trafficability gate | Live | `src/farmbench/engine/soil.ts#isTrafficable` gates GDD accrual in agronomy; `#soilTrafficabilityReason` is published in `get_field_status.trafficabilityReason`; `work-windows` also gates spray/harvest | source-verified |
| Compaction | Live | `field.compaction` feeds `soilGradingQualityFactor` and the spatial kernels; compaction is relieved slowly by freeze-thaw/biology in the agronomy Night pass | source-verified |
| Stone penalty | Live | `soil-grading.ts#stoneDamageProbability` with 0.7x sensitivity for oilseeds; `get_field_status.stoneLoad` publishes the load | source-verified |
| Per-field rain/hail variation | Live | `src/farmbench/engine/weather.ts#fieldWeather` + `spatial/weather-field.ts#hailSwathForDay`; hail damage is folded into the stand by `crop-kill-gates` | source-verified |
| Mulch residue credit | Live | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` includes `sunflower` (line 1146); consumed at `src/farmbench/engine/crop-completion.ts:978` (`mulchBeforeTill`) for the +2.5% establishment leg | source-verified |
| Rotation interval 2 | Priced, not refused | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.sunflower = 2`; `#rotationAcceptance` always accepts the planting (agent free will) and returns a penalty; `#refinedRotationQualityFactor` clamps 0.72-1.05 and charges consecutive-crop penalties | source-verified |
| Shared Sclerotinia pathogen | Live | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` maps `sunflower` and `dry_bean` to `sclerotinia`; `#rotationPathonPressure` walks the host group and `refinedRotationQualityFactor` applies `1 - 0.08 x pressure`; `get_field_status.rotationPathogenPressure` publishes it | source-verified |
| Preceding sunflower penalises next susceptible crop | Live | Same host-group walk on the following crop's history (dry bean or sunflower), plus the harvest Sclerotinia branch in stage 09 | source-verified |
| Favourable rotation quality bonus | Live | `refinedRotationQualityFactor` grants +2% for a legume predecessor (except canola) and clamps upward to 1.05 | source-verified |
| Stubble flag changes residue handling at harvest | Live | `sunflower.json` flag `stubble_crop`; harvest reads `STUBBLE_RESIDUE_FRACTION` in `src/farmbench/engine/crop-zone-commit.ts` and `crop-completion-harvest.ts` | source-verified |
| Hive option shown near the field | Partial | `getCropGuide.oilseedPollination` prose and `getFieldStatus.pollination` at flowering name `manage_bees`; see SUF-08 in stage 05 for the reachability limit | source-verified |

## Trace

- Agronomy per-field pass: `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `applyCropNutrientUptake` -> `advanceCropStandTick` (daily quality with `phQualityFactor`, `waterQuality`, `thermalQuality`, `pestQuality`, `physicalQuality`, `managementQuality` including `refinedRotationQualityFactor`).
- Planting: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `yieldPotential` with the soil-class and management-zone factors.
- Persisted state: `field.soil`, `field.compaction`, `field.stoneLoad`, `field.fieldHistory`; bounded to four seasons by `field-history.ts`; validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Observation: `get_field_status` rows carry `trafficable`, `soilClass`, `compaction`, `stoneLoad`, `trafficabilityReason`, `rotationPathogenPressure`, `fieldHistory`.
- Ledger/NAV: no direct posting from this stage; soil-quality and class effects reach NAV through harvest yield and `environmentalQualityBreakdown`.

## Notes

- Rotation is a priced penalty rather than a hard refusal by design (`lat.md/land-water.md` documents "agent free will"). An agent can plant sunflower back-to-back but pays the interval/consecutive penalty and the Sclerotinia host pressure. This matches the design intent; it is not a defect.
- The catalog describes sunflower water-sensitivity peak as "seed fill"; that affects Ky mapping in stage 04, not site selection.
