# sorghum - FarmBench individual-entity readiness audit

Entity: `sorghum` ("Sorghum (millet)"). Prompt: `prompts/plan-prompt/crops-06-sorghum.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: distinct catalog row, 38 C upper GDD ceiling, an explicit
  shallow `WATER_STRESS_KY.sorghum` of 0.65 that is selected for the crop and is
  flatter than corn's 1.3/1.5, 70,000 seeds/ac, 110 bu/ac at 450c/bu, 56 lb/bu.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | partially functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | partially functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/sorghum.json`: GDD 10/38/1,300, May 15-Jul 5,
  harvest Sep 15-Oct 31, ceiling 110 bu/ac, 450c/bu, N reference 100,
  70,000 seeds/ac, 0.85 stand, 35 L/ha.
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sorghum` = `{ overall: 0.65 }`,
  selected by `#waterStressCropIdFor` (`sorghum` -> `sorghum`).
- `src/farmbench/catalog/data/markets/markets.json` lists sorghum only under
  `spot_elevator`.
