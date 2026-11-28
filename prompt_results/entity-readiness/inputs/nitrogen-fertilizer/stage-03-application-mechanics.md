# Stage 03 — Application mechanics (nitrogen fertilizer)

**Intent.** N moves into the soil pool with the published rate/units and efficacy; not just a notice.

| Gate | Current source | Result |
|---|---|---|
| Work order | `createFertilizerWorkOrder` (registry-work-orders.ts 900-1100): product/rate/window/growth-stage gates | Pass with F-I1/F-I2 |
| Conversion | `fertilizerNutrientApplication` (fertilizer.ts 32-67): lb/ac -> kg/ha, N basis with optional retention factor | Pass/F-I3 |
| Soil mutation | `applyFieldOperationCompletion` (crop-operations.ts 238-276) -> `applyNutrients` (soil.ts 636-645) -> `applyNutrientFlux` | Pass |
| Efficacy | split-N + urea-incorporation factors derived from state at completion (248-275) | Pass |
| Expiry authority | caller `expiredStock`/`expiredOverride` (1040-1065) | F-I1 |

**Evidence matrix:** conversion [source-verified Pass]; applyNutrients [source-verified Pass]; state-derived efficacy [source-verified Pass]; caller expiry [source-verified F-I1]; no max rate (942-985) [source-verified F-I2]; retention default [source-verified F-I3].

**Findings:** F-I1 (High), F-I2 (Medium), F-I3 (Medium). **Regression:** + correct rate/window -> soil N rises with efficacy; - expired/forged override, out-of-window, over-max -> specific rejection with no mutation.
