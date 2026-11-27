# Stage 5 — Harvest export and profit

**Question:** does a fixed-seed 365-day year make nutrient physiology consequential? **Verdict: partial — export and yield are wired; profitability and a physiology counterfactual are not.**

## Design intent
`lat.md/crops.md#Yield and harvest` says harvest export is capped by the available soil pool and yield comes from potential × quality; `lat.md/scoring.md#NAV and outcomes`/`README.md` define the profitability floor.

## What works
- `settleCropNutrientsAtHarvest` exports only net nutrients actually taken up, capped by the soil pool (`src/farmbench/engine/crop-nutrients.ts:290-366`), so a higher realized yield cannot overdraw N/P/K (CHANGELOG).
- Soil N/P/K are priced into NAV via `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:285-328`) and the `soil_fertility` lens counterfactual proves careful (N 95 / P 38 / K 200) NAV > control (N 20 / P 8 / K 70) (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13,36-49`).
- `nutrientQuality × phQualityFactor` reaches cumulative quality and hence saleable lot value (`agronomy.ts:1201-1203`; `yield.ts:27-33`).

## What is broken for an AI agent
- **Seed 1 is unprofitable**: `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: −470,673`, `profitable: false`; seeds 2/3 are positive. The prompt's example seed cannot show a profitable physiology-driven year.
- **No physiology counterfactual.** `ENVIRONMENTAL_LENSES` has `soil_fertility` (pool levels) but no sufficiency/uptake/pH lens; there is no seeded proof that following beta-shaped uptake and keeping sufficiency in range beats a blanket or ignored application.
- The agent cannot perceive sufficiency during the season (stages 1/4), so even a profitable seed would not let it *demonstrate* the physiology edge through the public tool surface.

## How to fix
1. Publish a profitable fixed-seed baseline for the physiology lens and enforce the profitability floor in `scripts/check-reference-year.ts`.
2. Add a `nutrient_sufficiency` counterfactual (timed split application following `betaUptakePeak` vs single blanket application) with a NAV band.
3. Land the perception fixes (stages 1/4) first so the driver can make the sufficiency-based decisions the counterfactual is meant to prove.
