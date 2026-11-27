# Stage 3 — Beta-shaped uptake over thermal time

**Verdict: FUNCTIONAL — stage-shaped demand really draws from the pools.**

- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes:407-415` returns `(alpha, beta)` curves per crop/nutrient; `#cumulativeBetaUptake:617-648` evaluates the normalized beta CDF; `#nutrientDemandForGddInterval:651-680` multiplies total seasonal uptake by `CDF(end) − CDF(start)` over the GDD interval actually elapsed.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake:187-327` calls that helper at `:232-238` with `stand.gddAccrued → gddAccrued + gddIncrement`, calculates N fixation and an OM credit, caps uptake by the live pool (`:251-262`), and debits all three pools through `applyNutrientFlux` (`:272-280`).
- The crop tick invokes it at `src/farmbench/engine/agronomy.ts:929-940`, so uptake is a real daily settlement, not an advisory curve. A missing crop profile throws rather than silently exporting zero (`crop-nutrients.ts:197-199`).
- The one-shot beta CDF implementation also powers the advisory `nutrientUptakeProfile` (`nutrient-demand.ts:712`), but that profile is not exposed through a tool (stage 1).

Design intent: `lat.md/nutrient-herd-detail.md#Uptake shapes` — "demand is distributed over the GDD interval actually elapsed rather than applied as a flat per-tick rate."
