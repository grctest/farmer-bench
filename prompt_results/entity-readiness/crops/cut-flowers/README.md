# cut_flowers - FarmBench individual-entity readiness audit

Entity: `cut_flowers` ("Cut flowers - repeat-cut bouquet flowers").
Prompt: `prompts/plan-prompt/crops-16-cut-flowers.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the crop exists with a catalog row, 45,000 seeds/ac, four
  planned cuts, `flowering` maturity, a per-cut Celsius GDD basis, bunch units,
  florist a/b/c/cull grades, per-cut cut counters and a bunch-denominated cooler
  with capacity gates. Daily florist demand is only 120-480 bunches while one
  acre can yield far more, and rain/wind bloom damage is not priced.
- Economic viability: **not established**; the demand cap is a structural
  economic finding.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition across four cuts | fully functional |
| 4 | Weather, Celsius GDD, flowering gate | fully functional |
| 5 | Management practices | partially functional |
| 6 | Planting calendar | partially functional |
| 7 | Growth and four-cut stand | fully functional |
| 8 | Cut timing | fully functional |
| 9 | Cut execution, bunch units, grading | fully functional |
| 10 | Sale economics by florist grade | partially functional |
| 11 | Cold chain | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/cut_flowers.json`: `expected_cuts_per_year: 4`,
  `maturity_stage: flowering`, harvest months [6,7,8,9], 45,000 seeds/ac, 0.82 stand,
  ceiling 12,000 bunch/ac, 650c/bunch, N reference 130.
- `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES` = 120 and
  `#FLORIST_DEMAND_MAX_BUNCHES` = 480.
- `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` and
  `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (0/0.08/0.22/0.65).
