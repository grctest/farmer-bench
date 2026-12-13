# Stage 07 - Growth and monitoring

**Verdict: Partially functional.** The stand lifecycle (GDD ladder, daily quality, pollination, stress readouts) is live and published. One Low finding: `get_field_status` has no generic next-enabling-tool for the annual crop lifecycle (SUF-12); the specific sub-blocks that do publish one are listed below.

## Claim under test

Stages run planted -> emergence -> vegetative -> flowering -> grain fill -> mature. `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay` and `photoperiodFactor` must advance the stand with 1,200 GDD at a 38 C ceiling; vernalization must be irrelevant; `dailyQualityProduct` must be stage-gated; and `get_field_status` must publish population, stage, predicted flowering, pollination status, water/nitrogen stress and the next enabling tool.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Canonical stage ladder | Live | `phenology.ts#stageForGdd` -> `planted`, `emergence`, `vegetative`, `flowering`, `grain_fill`, `mature` from `STAGE_GDD_FRACTIONS`; `#stageForStandGdd` is the current authority | source-verified |
| Stand creation and daily advance | Live | `#createCropStand` (validates base/upper/target/date), `#advanceCropStandTick`, `#advanceStandDayWithClimate`; agronomy calls the tick each phase | source-verified |
| Effective GDD with climate gates | Live | `#effectiveGddForDay` applies vernalization (only when supplied), photoperiod and solar scaling; `#photoperiodFactor` exists but sunflower is day-neutral (no photoperiod class), so the factor is neutral | source-verified |
| Vernalization irrelevant | Live | `sunflower.json` `vernalization_included: false`; no `vernalizationHours` is seeded for the stand; `stageForStandGdd` gates only when the stand opts in | source-verified |
| Daily quality is stage-gated | Partly | The quality *product* is not stage-gated, but its channels are: pest profiles use `susceptibleStages`, flowering heat applies only at `flowering`, Ky maps stages, and Sclerotinia is a flowering-window branch. `dailyQualityProduct` is the geometric product with per-crop sensitivities | source-verified |
| `get_field_status` population | Live | `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crop.stage`, `gddAccrued` | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDay` + `floweringProjection` (`assumedGddPerDay: 12`, `advisory: true`) | source-verified |
| Pollination status | Live at flowering | `pollination { factor, shortfallPct, hivesRequired, hivesEffective, bloomSprayHiveRisk, enablingTool }` and `pollinationDeficit` when the stand is `flowering` | source-verified |
| Water/nitrogen stress | Partial | ET demand/actual/deficit and `cropQuality` are published; soil N is published but there is no single "nitrogen stress" field on the field row | source-verified |
| Next enabling tool | Partial | Published inside specific blocks (`flowerCutting.enablingTool`, `contractSettlement.enablingTool`, `pollination.enablingTool`, `plowRequiredAlert`, `weedRisk` alerts); no generic next-tool for plant/spray/fertilise/harvest (SUF-12) | source-verified |

## Finding

**SUF-12 (Low) - no generic next-enabling-tool for the annual lifecycle.** `getFieldStatus` publishes enabling tools only for selected sub-blocks. An agent reading a sunflower stand at vegetative stage gets no single `nextTool` naming `fertilise_field`, `spray_field`, `manage_bees` or `harvest_field`; it must infer the next action from stage and alerts. This is agent friction, not a dead mechanic. Fix and scenarios in `findings-and-fixes.md`.

## Trace

- Tick: `agronomy.ts#createAgronomySystem` -> `quarterlyCropGdd` -> `advanceStandDayWithClimate` -> `advanceCropStandTick` -> `stageForStandGdd`, accumulator close at Night -> `dailyQualityProduct`, `seasonQualityIndex`, `biologicalYieldPerAcre`.
- Persisted: `field.cropStand` (`gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityHistory` capped by design, `biologicalYieldPerAcre`, `sensitivities` sum to 1 - enforced by the invariant hub).
- Observation: `get_field_status` (order 1.5), `get_crop_guide` (7.5, stage aliases and GDD target), `get_observation` average ET/water-stress diagnostics.
- Ledger/NAV: growing crop valued by `crop-valuation.ts#growingCropValueCents` into NAV; harvest posts the real ledger entries.
