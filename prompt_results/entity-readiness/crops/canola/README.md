# canola - FarmBench individual-entity readiness audit

Entity: `canola` ("Canola/rapeseed (spring type)"). Prompt: `prompts/plan-prompt/crops-08-canola.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the tiny 5.5 lb/ac seed rate loads, the 0.65 final-stand
  fraction is the one stand fraction actually applied to yield, `fs25_boosted`
  pollination is live, and the legume-credit exclusion is explicit in code.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition (no legume credit) | fully functional |
| 4 | Weather, pollination | fully functional |
| 5 | Management practices | fully functional |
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

- `src/farmbench/catalog/data/crops/canola.json`: GDD 5/30/1,100, 5.5 lb/ac seed,
  0.65 stand, 60 bu/ac ceiling, 1,050c/bu, N reference 80, no N credit,
  `pollination_effect: fs25_boosted`.
- `src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`
  contains `canola`, so a preceding legume cannot grant it the +quality bonus.
- `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no `canola` key.
