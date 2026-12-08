# Stage 5 — Fertility and yield debit

Do lost topsoil and nutrients reduce pools and settled yield?

## What works

- Nightly topsoil loss calls `applyErosionSoilDebit(soil, nightlySoilLossKgHa, 2, lossFraction)`, which caps losses by available pools and returns `soilLostKgHa`, `organicMatterLostPct` and a nutrient `losses` record (`src/farmbench/engine/soil.ts:1472-1532`, `src/farmbench/engine/agronomy.ts:1471-1484`).
- `erosionLossKgHa` also enters `soilMemoryYieldFactor` in the yield product (`src/farmbench/engine/agronomy.ts:1752-1761`), so erosion drags yield as well as pools.
- P/K runoff is applied to the pools through `applyNutrientFlux`, and `get_nutrient_status` exposes the resulting N/P/K pools (`src/farmbench/tools/registry/observability.ts:2597-2602`).

## What is broken or missing for an AI agent

- **Observation (not filed as a defect): the pool debit is very small relative to the reported erosion.** `lossFraction = min(0.002, nightlySoilLossKgHa / 100_000)` (`src/farmbench/engine/agronomy.ts:1475`), and `applyErosionSoilDebt` itself caps the fraction at 0.2 (`src/farmbench/engine/soil.ts:1492-1495`). With a typical annual erosion of a few thousand kg/ha the nightly fraction is ~1e-5, so the fertility consequence is dominated by the yield multiplier rather than the nutrient mass balance the docs imply. This may be deliberate calibration, so it is recorded for review rather than ranked.
- There is no read that reconciles `erosionLossKgHa` (annual rate) against `soilLostKgHa` (actual removed mass) over the season, so the agent cannot check whether the debit matches the reported erosion.

## What is live

Both a pool debit and a yield drag exist; erosion is not only a display number.
