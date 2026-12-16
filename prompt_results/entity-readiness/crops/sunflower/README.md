# sunflower - FarmBench individual-entity readiness audit

Entity: `sunflower` ("Sunflowers", oilseed). Prompt: `prompts/plan-prompt/crops-07-sunflower.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the row is pound-denominated (2,200 lb/ac ceiling at 25c/lb),
  `fs25_boosted` pollination sensitivity is live, and the shared Sclerotinia host
  group with dry beans is a real rotation input.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | partially functional |
| 4 | Weather, pollination | fully functional |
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

- `src/farmbench/catalog/data/crops/sunflower.json`: GDD 6.7/38/1,200, 22,000 seeds/ac,
  0.9 stand, ceiling 2,200 lb/ac, price 25c/lb, N reference 50,
  `pollination_effect: fs25_boosted`.
- `src/farmbench/engine/bees.ts`: `sunflower: [0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']]`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`:
  `sunflower: 'sclerotinia'` shared with `dry_bean`.
