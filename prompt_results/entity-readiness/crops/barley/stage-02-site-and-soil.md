# Stage 2 — Site and soil: best and worst ground

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

The agent wants well-drained, trafficable, moderately fertile ground free of
compaction/stone ceiling, pH in the sufficiency band, no frost pocket or hail
swath, and a clean rotation; the worst ground is waterlogged, crusted,
compacted, shallow/stony, off-pH, or following a cereal host.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_field_status` and `get_soil_report` publish soil class, pH, moisture, compaction, stone and trafficability; `get_crop_guide` publishes rotation interval. |
| Reachable | pass | All reads are phase `'*'`; no enabling tool for soil reads. |
| Executed | pass | Agronomy tick calls soil stress and trafficability gates before fieldwork and GDD accrual. |
| Effective | pass | Soil-class multiplier, pH, water, compaction and stone change realised yield and stand survival. |
| Observable | pass | `soilTrafficabilityReason`, `fieldDecisionProjection`, drainage status and mulch-carry state disclose the next enabling tool. |
| Settled / durable | pass | Residue/compaction/pH/history persist on the field and survive the year boundary. |
| Repeatable | pass | Rotation memory is bounded to four seasons and re-derives the same penalty each cycle. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Soil state | `src/farmbench/engine/soil.ts#createSoil`, `#updateSoilWithFlux`, `#SOIL_NITROGEN_BASELINES`, `#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | Texture-based water/nutrient truth; N loss on wet ground is priced and reconciled. | source-verified |
| Stress / pH | `soil.ts#waterStress`, `#nutrientSufficiency`, `#phQualityFactor` | Feed the yield limiters published in observation. | source-verified |
| Trafficability | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `work-windows.ts#workWindowGate` | Frozen (<2 °C) or ~95% field-capacity ground blocks work; `trafficOverride` can force work with priced mud wear/fuel. | source-verified (doc + callers) |
| Texture physics | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` | Field capacity/wilting point drive ET deficit and waterlogging. | source-verified |
| Compaction / stone | `soil.ts` compaction and stone penalty; `crop-completion-harvest.ts:1427` `stoneDockage`; `harvest.ts#rockIngestionOutcome` | Stone ceiling and compaction reduce harvest quantity/quality and machinery risk. | source-verified |
| Frost pocket / hail | `weather.ts#frostPocketOffsetForProfile`, `frostPocket-math.ts`; `weather.ts#hailSwathForDay`/`#hailDamageForField`, `spatial/weather-field.ts#hailSwathForDay` | Per-field frost floor and seeded hail swath make microclimate consequential; `fieldWeatherProfileForField` can persist a caller location. | source-verified |
| Rotation | `crop-quality.ts#ROTATION_INTERVAL_YEARS.barley = 1` (1691), `#ROTATION_PATHOGEN_HOST_GROUPS.barley = 'sorghum_small_grain'` (1661), `#rotationPathogenPressure` (1722), `#refinedRotationQualityFactor` (643) | A preceding wheat/oat/sorghum/barley keeps host-group pathogen pressure; a preceding soybean/alfalfa/cover_mix grants +2% quality credit (only canola excluded, line 632). | source-verified |
| Mulch bonus | `timing-curves.ts#MULCH_BONUS_CROPS` (1141), `crop-completion.ts:985–1019`, `yield.ts#MULCH_BONUS_LEG = 0.025` (496) | A recorded mulch before the last tillage earns +2.5% on barley at planting settlement; stale order earns nothing. | source-verified |
| Drainage | `tile-drainage.ts#installTile`, `#dailyTileDrainageMm`, `#drainedWaterloggingFactor`, `#effectiveDrainageCoefficientMmPerDay` | Tile improves waterlogging and reopens trafficability; blowout is a real work order. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Soil class / pH / trafficability / compaction / stone read by crop path | `soil.ts`, `yield.ts`, `crop-completion.ts` | source-verified | pass |
| `rotationPathogenPressure` keeps Fusarium pressure from a preceding cereal | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure` | source-verified | pass |
| Preceding soybean/alfalfa/cover returns credit and quality bonus | `crop-quality.ts#refinedRotationQualityFactor:667–672`; `crop-zones.ts#legumeNCreditForCrop` | source-verified | pass |
| Mulch bonus reaches soil state for a stubble/straw system | `crop-completion.ts:996–1019` + `yield.ts#MULCH_BONUS_LEG` | source-verified | pass |

## Findings

None.
