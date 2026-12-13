# Stage 07 - Growth and monitoring

**Verdict: Partially functional.** The stand lifecycle is live and published, but canola has no pest or disease profile at all (CAN-03) and `get_field_status` has no generic next-enabling-tool for the crop (CAN-06).

## Claim under test

Stages run planted -> emergence -> vegetative -> flowering -> pod fill -> mature. `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay` and `photoperiodFactor` must advance the stand at 1,100 GDD and a 5 C base; vernalization must be irrelevant; `dailyQualityProduct` must be stage-gated; and `get_field_status` must publish population, stage, predicted flowering, pollination status, water/nitrogen stress and the next enabling tool.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Stage ladder | Live | `phenology.ts#stageForGdd` / `#stageForStandGdd` over `STAGE_GDD_FRACTIONS`; `get_crop_guide` publishes canola stages and the `pod fill -> grain_fill` alias | source-verified |
| Stand creation and daily advance | Live | `#createCropStand`, `#advanceCropStandTick`, `#advanceStandDayWithClimate` in the agronomy tick | source-verified |
| Effective GDD gates | Live | `#effectiveGddForDay` (vernalization only when supplied, photoperiod, solar); canola is day-neutral so photoperiod is neutral | source-verified |
| Vernalization irrelevant | Live | `canola.json` `vernalization_included: false`; no vernalization hours are seeded | source-verified |
| Daily quality stage-gated | Partly | Channels are stage-gated (heat at flowering, Ky stages, pest susceptible stages), the product itself is the six-channel geometric mean | source-verified |
| Pest/disease pressure | **Absent** | No `PEST_PROFILES` entry has `canola` in `cropIds`; `profileForCropState('canola', ...)` returns undefined; no harvest disease branch. Sclerotinia, blackleg and flea beetle never occur | source-verified |
| `get_field_status` population/stage | Live | `crop.stage`, `gddAccrued`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDay` + `floweringProjection` (`advisory: true`) | source-verified |
| Pollination status | Live at flowering | `pollination` block with `hivesRequired`/`hivesEffective`/`enablingTool` and `pollinationDeficit` | source-verified |
| Water/nitrogen stress | Partial | ET demand/actual/deficit and `cropQuality` published; soil N published; no single nitrogen-stress field | source-verified |
| Next enabling tool | Partial | Only block-specific hints; no generic lifecycle `nextTool` (CAN-06) | source-verified |

## Findings

**CAN-03 (Medium) - no pest/disease profile for canola.** `PEST_PROFILES` covers corn, soybean, wheat/barley, potato, waterhemp and dry-bean/sunflower Sclerotinia; canola has none. `fieldPestQuality` therefore runs without a profile: no susceptible-stage disease pressure, no `pestObservationAlerts`, and no harvest pest settlement. Canola's major pathogens (Sclerotinia stem rot, blackleg) and insects (flea beetle) are structurally impossible in the simulation.

**CAN-06 (Low) - no generic next-enabling-tool.** As in the other crop audits, `getFieldStatus` publishes enabling tools only in selected sub-blocks, so an agent must infer the next action from stage and alerts.

## Trace

- Tick: `agronomy.ts#createAgronomySystem` -> `quarterlyCropGdd` -> `advanceStandDayWithClimate` -> `advanceCropStandTick` -> Night close -> `dailyQualityProduct`, `seasonQualityIndex`, `biologicalYieldPerAcre`.
- Pest path: `agronomy.ts#pestPressureComponents`/`fieldPestQuality` -> `pests.ts#profileForCropState` (undefined for canola).
- Persisted: `field.cropStand`; sensitivities sum to 1 (invariant hub).
- Observation: `get_field_status`, `get_crop_guide`, `get_observation` ET diagnostics.
- NAV: `crop-valuation.ts#growingCropValueCents`.
