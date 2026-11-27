# Stage 6 — Yield and profit

**Verdict: REWARD PATH IS LIVE; NO PUBLISHED PROFIT PROOF FOR THIS LENS.**

- Keeping N in the pool is consequential: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (`:187-327`) draws staged demand from real pools and produces `nutrientQuality` (Liebig min of N/P/K sufficiency), which `agronomy.ts:1508-1510` multiplies by `soil.ts#phQualityFactor` into the stand's daily nutrient quality. That product accumulates into `cumulativeQuality` and reaches harvest value (`crop-completion.ts:2160-2171`). Losses in `updateSoilWithFlux` therefore reduce later sufficiency.
- Harvest export debits pools after settlement (`crop-completion.ts:1687`), so the season closes the loop.
- **Gap:** no fixed-seed counterfactual shows that timing applications around wet-spring retention improves profit. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable (`profitCents: -20105289`); root `README.md:3-5` disclaims it as an evaluation. **Source-verified from committed artifacts; no runtime probe run here.**
- Because `wetSpringRetention` is advisory (stage 3), the agent's best timing decision cannot change the applied N actually retained today.

Design intent: `lat.md/nutrient-herd-detail.md#Timing and retention`; `lat.md/design-decisions.md#Evidence over claims`.
