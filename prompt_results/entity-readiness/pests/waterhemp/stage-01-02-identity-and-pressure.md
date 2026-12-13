# Stages 1-2 - Identity and pressure model (waterhemp)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and profile

| Gate | Evidence | Result |
|---|---|---|
| Exactly one registry entry | `PEST_PROFILES.waterhemp` (`src/farmbench/engine/pests.ts:473`) | Pass |
| Kind and hosts | `kind: 'weed'`, `cropIds: ['corn','corn_early','soybean']` (`pests.ts:476-477`) | Pass |
| Band / threshold | `baseTempC: 10`, `upperTempC: 35`, `degreeDayThreshold: 250` (`pests.ts:478-480`) | Pass |
| No wetness requirement | `leafWetnessThresholdHours` absent (`pests.ts:473-486`) | Pass |
| Economics / loss | `actionThreshold: 0.18`, `treatmentCostCentsPerAcre: 1800`, `treatmentEfficacy: 0.85`, `maxYieldLossPct: 0.3` (`pests.ts:481-484`) | Pass |
| Stage gate | `susceptibleStages: ['emergence','vegetative','flowering']` (`pests.ts:485`) | Pass |
| Deterministic first match | `profileForCropState` iterates insertion order and replaces only on strictly greater pressure (`pests.ts:535-559`). For corn the candidates are corn_rootworm (`:349`), gray_leaf_spot (`:377`) and waterhemp (`:473`), each scored on its own guild; ties keep the earliest. (The prompt's "potato blight before PVY/blackleg" example is a copy from the potato prompt and does not apply here.) | Pass |
| Scouting exposure | `scout_field` (`field-work.ts:698`) -> `pestProfileForCrop` (`field-work-advisory.ts:97`) -> profile; card numbers from `pestEpidemiologyAdvice` (`:116`) | Pass |

## Stage 2 - Pressure and infection model

| Check | Evidence | Result |
|---|---|---|
| Degree days | `pestDegreeDaysForDay` (`pests.ts:749-771`), used for weeds in `pestPressureComponents` via `pestWeatherGrowthFactor` (thermal only for non-disease, `pests.ts:845-850`) | Pass |
| Wetness | `leafWetnessHours` (`pests.ts:777-802`) is only consumed for diseases (`pests.ts:851-862`); waterhemp has no wetness threshold, so this is correct by category | Pass (W-05) |
| `diseaseInfectionPressure` for waterhemp | Throws `TypeError` because the profile is not a disease (`pests.ts:876-879`) | Not applicable by type |
| Bounded pressure | `pestAccrualBasisPoints`/`pestAddBasisPoints` clamp at 100% (`pests.ts:48-83`); `pestQuality` clamps 0..1 (`:278-285`) | Pass |
| Seeded/deterministic | Field hash `seed:fieldId:cropId` (`agronomy.ts:887-892`) plus day/daysPlanted; no RNG | Pass (deterministic) |
| Pressure reads the seedbank | **No.** `pestPressureComponents` takes only seed, day, fieldId, cropId, daysPlanted, profile, stage and options; `field.weedSeedbank` is never passed (`agronomy.ts:863-971`, caller `:1625-1634`). The seedbank enters only `fieldPestQuality`'s flat penalty `0.2 * seedbank` (`agronomy.ts:1032`) and other yield factors | W-07 |

Arithmetic illustration (source-derived): weeds growth is `min(0.5, 0.02 + hashShare + day/365*0.05 + daysPlanted*0.002)` (`agronomy.ts:917-923`), which exceeds the insect and disease growth terms at the same day, so waterhemp is the most frequent corn/soybean first match once its stage list admits the stage.

## Verdict for stages 1-2

Identity is complete and pressure is deterministic and bounded. The pressure does not depend on the weed seedbank (W-07), so infestation density only enters through a flat quality penalty.
