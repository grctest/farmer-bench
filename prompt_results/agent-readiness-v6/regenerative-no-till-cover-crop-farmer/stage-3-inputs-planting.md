# Stage 3 - Inputs and planting

Verdict: **Fully functional**.

Goal: seed/cover/amendment catalog ids, delivery timing, costs, field eligibility, work-order activation and amendment caps.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Inputs | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) - catalog price, next-morning delivery (`NEEDS_INPUT_DELIVERY`) | source-verified |
| Cash crop | `plant_field` -> planting work order (`createPlantingWorkOrder`, `src/farmbench/tools/registry-work-order-planting.ts`) with window/soil-temp gates, seed-lot quality, zoned path | source-verified |
| Cover | `plant_intercrop` -> `plantIntercrop` (`src/farmbench/engine/intercropping.ts`) with `INTERCROP_PROFILES` seed costs (clover 3,200c/ac etc.) | source-verified |
| Amendment | `apply_soil_amendment` -> `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts`) charges the fertilizer account, stores a capped dated record; `AMENDMENT_PROFILES`; window check `amendmentApplicationInWindow` against `AMENDMENT_OUT_OF_WINDOW_STAGES`; over-application penalty | source-verified |
| Tools | `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`, `intercroppingToolEntries` | source-verified |
| Activation | work orders bind qualified machine/operator or queue with activation hint | source-verified |

## Gate Results

All applicable gates pass: catalog ids validated, costs posted once, caps bounded, and refusals are specific.

No findings at this stage.
