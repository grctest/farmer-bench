# Stage 7 - Growth and monitoring (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

Stage ladder (shared `STAGE_GDD_FRACTIONS`): planted/emergence 0, vegetative 0.15, flowering 0.5, grain_fill 0.7, mature 0.95. At the catalog 1,250 GDD target: flowering 625, grain fill 875, mature 1,187.5. At corn's 1,425: flowering 712.5, mature 1,353.75 - about 87.5 GDD (~7.3 days at 12 GDD/day) earlier for the early hybrid.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| `createCropStand` carries valuation terms and sensitivity tuple | pass | `src/farmbench/engine/phenology.ts:442-504`; sensitivities sum checked by invariants |
| `gddForDay` is Celsius, base/upper bounded | pass | `phenology.ts:508-531` |
| `stageForGdd` ladder | pass | `phenology.ts:534-548` |
| `advanceStandDayWithClimate` integrates GDD/vernalization/photoperiod/solar | pass | `phenology.ts:1212-1259` |
| `effectiveGddForDay` day-neutral pass-through | pass | `phenology.ts:1147-1184`; `photoperiodResponseClassForStand` returns `day_neutral` unless vernalizationIncluded/winter wheat (`agronomy.ts:291-310`) |
| `photoperiodFactor` exists but irrelevant to corn_early | pass | `phenology.ts:1095-1113`; no photoperiod input is supplied for day-neutral stands |
| Vernalization correctly irrelevant | pass | `corn_early.json` `vernalization_included: false`; `createCropStand` only stamps `vernalizationHours` when included (`phenology.ts:472-474`) |
| `dailyQualityProduct` stage-aware | pass | quality channels are sampled each tick and stage-gated pest pressure flows through `pestPressureComponents`; the geometric product is what harvest valuation reads (`phenology.ts:831-868`; `lat.md/crops.md`) |
| 1,250 GDD target reaches the stand | pass | `clampVarietyGddTarget(effectData.varietyGddTarget, crop.gdd.to_maturity_c_days)` (`crop-completion.ts:1124-1127`); a named `corn_early_95rm` SKU supplies 1,150 (inside the ±10% band) |
| Field status publishes population/stage/flowering/water stress/next tool | partial | stage/population/flowering/Ky/ET published (`observability.ts:677-722, 940-971`); nitrogen stress is published only for sorghum (`:907-939`), so a corn stand has no N-stress readout; `nextEnablingTool` is published in the sorghum block only. See CE-18 | source-verified |
| Lagging stand visible | pass | `gddAccrued`, stage, `predictedFloweringDay`, `daysBehind` style reads via crop guide and zone detail | source-verified |
| Approaching heat window visible | pass | flowering projection advisory + `floweringHotDays` + heat alert in `observe-alerts.ts` (`FLOWERING_HEAT_RULES` read at `:1349`) |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `get_field_status`, `get_crop_guide` | read-only, all phases | source-verified |
| Availability predicate | `availableToolsForState` | observe domain always available | source-verified |
| Handler | `getFieldStatus`, `getCropGuide` | project existing engine fields | source-verified |
| Engine mutation | agronomy per tick -> `advanceFieldCrop` | GDD, stage, quality, telemetry | source-verified |
| Scheduler/Night | `createAgronomySystem` | 4 ticks/day | source-verified |
| Persisted state | `CropStand.gddAccrued/stage/qualityHistory/waterStressKyStage/etDeficitFactor` | durable |
| Observation | see matrix | partial N readout |
| Ledger/NAV | growing-crop NAV from `growingCropValueCents` | standard |
| Repeat path | per field/year |

## Findings

- **CE-18 (Medium)** - `get_field_status` publishes a nitrogen-stress index and next enabling tool only for `sorghum`; `corn_early` gets no N-stress observation despite being a 150 lb/ac N crop. Fix: project `nitrogenStress` from the stand's nutrient quality (same helper as the sorghum branch) for every crop with an uptake baseline, and name `fertilise_field`/`irrigate_field` accordingly. Positive: a low-sufficiency corn stand shows an N alert. Negative: a sufficient stand stays neutral.
- **CE-04 (Low)** - the earlier-maturity identity is a GDD target difference; the `relativeMaturityDays` label is not consumed by phenology.

## Verdict

**Partially functional.** The development model is complete and the early-maturity shift is real; the crop-specific monitoring surface has a nitrogen gap.
