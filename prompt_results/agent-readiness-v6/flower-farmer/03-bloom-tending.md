# Stage 3 — Bloom and tending

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` (field-work registry) | `spray_field`/`fertilise_field` required groups (`registry.ts:287-296`) | Agronomy tick advances stands nightly (`agronomy.ts` createAgronomySystem; Night phase decay caller `2090-2097`) | `floweringHotDays` published (`observability.ts:660`) | — | source-verified | Pass |
| Executed | — | — | `stageForStandGdd`: flower stands hold `flowering` once ≥0.5 GDD fraction, never aging to grain_fill (`phenology.ts:575-589`); `FLOWERING_GDD_FRACTION`=0.6 midpoint (`131-132`); fractions `113-122` | Predicted flowering day from fraction (`phenology.ts:396-399`) | — | source-verified | Pass |
| Effective (heat) | — | — | `floweringHeatGroup` flower branch (`crop-zones.ts:1490-1492`) → `FLOWERING_HEAT_RULES.cut_flowers{30C,2-4%/d}`, `sunflower_flowers{32C,2-4%/d}` (`timing-curves.ts:682-695`) → agronomy increments consecutive `floweringHotDays` at night only (`agronomy.ts:1746-1760`) → `flowerHarvestGrade` heat loss (`flower-quality.ts:59-66`) | Hot-days counter observable | Yield factor also via `floweringHeatYieldFactor` (≤0 floor) | source-verified | Pass — **AUD-02 resolved** (prompt note stale) |
| Effective (pest/fert) | Spray/weed reset pest quality (`agronomy.ts:977-995`); unsprayed floor ≈0.55 (docstring `:936`) | REI/label gates in work-order creation (not re-read line-by-line; tools exist) | `dailyQualityProduct` weighted geometric mean (`phenology.ts:727-765`); flower weights water .24 pest .13 nutrient .12 (`:799`) → `cumulativeQuality` → grade thresholds 88/72/50 (`flower-quality.ts:75-78`) | Quality history per stand | — | source-verified | Pass |
| Observable | — | — | Weather windows gate spray/harvest (`lat.md/weather.md:65` work windows) | Field status stage/hot-days | — | source-verified | Pass |

## Trace

Planting → nightly GDD/quality accumulation (`advanceCropStandTick`, Night closes daily integral `phenology.ts:687-723`) → flowering stage persists through windows → heat/pest/water/nutrient stresses enter `cumulativeQuality` → harvest grade. No advisory-only dead ends found in this chain; heat reaches grade through persisted `floweringHotDays`, not a notice.

Findings: none in this stage (AUD-02 closed).
