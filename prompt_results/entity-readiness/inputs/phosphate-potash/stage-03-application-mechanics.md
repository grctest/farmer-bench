# Stage 03 — Application mechanics (P2O5/K2O)

**Intent.** P/K move into soil pools with published conversion and runoff thresholds; not just a notice.

| Gate | Current source | Result |
|---|---|---|
| Work order | `createFertilizerWorkOrder` (900-1100): product/rate/window gates | Pass with F-I1/F-I2 |
| Conversion | `fertilizerNutrientApplication` (fertilizer.ts 59-66): `p2o5KgHaToElementalPKgHa`/`k2oKgHaToElementalKKgHa` — retention factor NOT read | Pass |
| Soil mutation | `applyNutrients` (soil.ts 636-645) -> `applyNutrientFlux` updates P/K pools | Pass |
| Expiry authority | caller `expiredStock`/`expiredOverride` (1040-1065) | F-I1 |

**Evidence matrix:** conversion [source-verified Pass]; applyNutrients [source-verified Pass]; caller expiry [source-verified F-I1]; no max rate [source-verified F-I2]. N-specific F-I3 dropped as inapplicable.

**Findings:** F-I1 (High), F-I2 (Medium). **Regression:** + correct rate -> soil P/K rise; - expired/override/out-of-window/over-rate -> specific rejection.
