# Stage 2 — Stage tracking

**Functional GDD→anthesis; projection is approximate and stage heat is visible only after onset.** GDD stages genuinely reach `flowering`, so heat can be tied to the reproductive stage rather than the calendar.

## Design intent

`lat.md/crops.md#Crop development` says stages are GDD-driven and heat at anthesis is stage-specific; the persona wants to track GDD progression to flowering.

## What works

- `stageForGdd` assigns `flowering` at `0.5 ≤ gdd/target < 0.7` (`phenology.ts#stageForGdd:276-291`), computed each tick from `stand.gddAccrued` (`phenology.ts#advanceCropStandTick:356-365`), with real base/upper cutoffs (`gddForDay:253-274`).
- `agronomy.ts` uses `field.cropStand.stage === 'flowering'` to gate pollination (`663-676`), the flowering-heat curve (`1024-1039`) and the heat-kill gate (`1109-1121`), so the stage is operational, not a label.
- `predictedFloweringDay` is derived at stand creation (`phenology.ts#createCropStand:224-230`) and published (`observe-views.ts:1295-1297`).

## What is broken / missing for an AI agent

- `predictedFloweringDayFor` uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:5-33`), so the projected date ignores crop-specific base temperatures, weather and vernalization/photoperiod gating; a corn stand (1425 GDD) projects ~119 days after planting regardless of actual thermal conditions.
- The projection is refreshed from the same constant at every tick (`phenology.ts:360-363`), so it never converges with observed `stand.gddAccrued`.
- No `gddToFlowering`/`gddFraction` output exists even though the keys are in the fallback schema (`input-schema-fallbacks.ts:115,583`), so the agent cannot see how close the stand is to the sensitive stage.
- `advanceStandDayWithClimate`/`advanceStandDay` remain dead entry points (`phenology.ts:294-315,735-785`); the live path is `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`.

## How to fix

Compute `predictedFloweringDay` from crop-specific GDD target, catalog base/upper temperatures and a seeded seasonal thermal-time forecast (or from observed `stand.gddAccrued` mid-season), and publish `gddToFlowering`/`gddFraction`. Collapse the dead advance helpers into the live path. Add a test that the projection tracks the realized flowering day within a published tolerance.

Citations: [[lat.md/crops#Crop development]], [[lat.md/tool-catalog#Observation and memory]].
