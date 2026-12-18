# Stage 7 — Growth and monitoring (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).
Related finding: `SB26-07` (Low, hard-coded root-bulking readout).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Stand creation and per-day advance | `phenology.ts#createCropStand`, `#advanceCropStandTick` (#700); prompt §97 confirms `advanceStandDayWithClimate` is test-only and `advanceCropStandTick` is the live authority | source-verified |
| GDD, stage and effective GDD | `phenology.ts#gddForDay` (#508), `#stageForGdd` (#534), `#stageForStandGdd` (#650), `#effectiveGddForDay` (#1147), `#solarGddModifier`; zoned caller `crop-zones.ts#776-821` | source-verified |
| Photoperiod classed per stand; sugar beet not long-day | `agronomy.ts#photoperiodResponseClassForStand`, `#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS`; `phenology.ts#photoperiodFactor` (#1095) | source-verified |
| Daily quality product stage-gated and persistent | `phenology.ts#dailyQualityProduct` (#831) called by `#advanceCropStandTick` (#782); `CropStand.qualityHistory` | source-verified |
| Observation publishes population, stage, predicted bulking, water/N stress, next tool | `tools/registry/observability.ts#get_field_status` (#498) stand block + sugar-beet projection (#987-1004); `engine/observe.ts#buildObservation` (#4013) | source-verified |
| Predicted flowering / frost-escape projection | `phenology.ts#predictedFloweringDayFor` (#22), `#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor`; marked advisory in field status | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `get_field_status` (`observability.ts#498`, read tool), `get_crop_guide` (#1674), `scout_field`, `get_zone_detail`; registry schemas via `registry.ts#844-905`/`#1157`. |
| Registration / availability | Single registry entries; admitted via `isAgentAdmitted` (#962); phase/state via `toolsForPhase` (#1037)/`availableToolsForState` (#1054). |
| Handler → mutation | Reads only; stand mutation happens in `crop-completion.ts#applyPlantCompletion` (`advanceCropStandTick` at #1896) and per-tick in `agronomy.ts#createAgronomySystem` via `gddForDay`/`effectiveGddForDay` (#1175-1196). |
| Scheduler / Night caller | `engine/agronomy.ts` advances every field/zone each tick; `engine/tick.ts#runTick` closes the phase; `assertStateInvariants` runs at #117. |
| Persisted state / invariant | `CropStand.gddAccrued/gddTarget`, `stage`, `cumulativeQuality`, `qualityHistory`, `baseTempC`, `upperTempC`, population; invariants validate finite/non-negative stand values. |
| Observation / alert | Field status publishes root-bulking projection, sugar/tare/grade/value factor, GDD accrued, stress readouts and next enabling tool; lagging stand is visible via GDD vs 1,550 target and quality trend. |
| Ledger / NAV | Growing-crop value from `crop-valuation.ts#growingCropValueCents` scales biological yield by `gddAccrued/gddTarget` capped at 1; no cash until harvest. |
| Evidence class | source-verified. |

## Assessment

An agent can see the stand advance across 1,550 °C-days, its stage, cumulative quality and
sugar trajectory, and the advisory flowering/bulking and frost-margin projections. The only
defect is `SB26-07`: the `rootBulkingStage` field is the constant `'grain_fill'`
(`observability.ts#1001`) rather than a stage derived from `stageForStandGdd`, so the readout
does not track a lagging or mature stand. That is localized observation drift, not a missing
growth loop.
