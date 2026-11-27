# Stage 5 — Fertility and yield debit

**Verdict: FUNCTIONAL — lost topsoil and nutrients reach pools and settled yield.**

- Pool debit: `applyNightlyErosionLoss` (`src/farmbench/engine/agronomy.ts:728-747`) scales N, P, K and organic matter by `lossFraction = min(0.002, nightlySoilLossKgHa/100000)` (`:1032`) and calls `soil.ts#applyNutrientFlux` (`:700-741`), a real pool mutation. Runoff separately debits P/K (`agronomy-field-weather.ts:310-317`).
- Yield: `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` (`:358-`) applies `1 − min(0.15, erosionLossKgHa / 20000)` (`:365`) and is called from `agronomy.ts:1261-1264` into `physicalQuality`, which folds into `cumulativeQuality` and hence harvest value (`crop-completion.ts:2160-2171`).
- Harvest stone/grading overlay also charges `soilLostKgHa` through `crop-completion.ts` (`:2315-2317`) and the field view (`observe-views.ts:1794-1797`).
- **Caveat:** the daily `lossFraction` is tiny (capped at 0.2% per night), so a single-year erosion penalty on N/P/K is small even though the externality is live and compounding.

Design intent: `lat.md/crops.md#Soil`, `#Yield and harvest`; `lat.md/enterprise-economics.md#Varieties and soil grading`.
