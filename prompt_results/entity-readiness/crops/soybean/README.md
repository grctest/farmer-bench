# soybean - FarmBench individual-entity readiness audit

Entity: `soybean` ("Soybeans"). Prompt: `prompts/plan-prompt/crops-03-soybean.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
horizon 365 days. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: catalog row, 140,000 seeds/ac, 1,200 GDD, 70 bu/ac ceiling,
  1,150c/bu, 60 lb/bu, 40 lb/ac legume credit consumed at harvest, +quality
  rotation memory, shatter rule and calibrated EMC are live.
- Economic viability: **not established**.

## Stage index (section 3)

Every stage with its gate/evidence matrix is in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition and legume credit | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | partially functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | fully functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/soybean.json`: GDD 10/30/1,200, May 10-Jun 25,
  harvest Sep 25-Nov 15, ceiling 70 bu/ac, 1,150c/bu, N reference 30 with a
  40 lb/ac credit, 140,000 seeds/ac, 0.875 stand, 214 L/ha.
- `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (soybean 40) consumed by
  `src/farmbench/engine/crop-completion-harvest.ts` at harvest and zone commit.
- `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre` and
  `#soybeanEmcMoisturePct` consumed by `harvest-moisture.ts`/`crop-completion-harvest.ts`.
