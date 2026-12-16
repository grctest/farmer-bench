# corn_early - FarmBench individual-entity readiness audit

Entity: `corn_early` ("Corn (early hybrid)"). Prompt: `prompts/plan-prompt/crops-02-corn-early.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
horizon 365 days. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: distinct catalog row and id; 1,250 GDD; 195 bu/ac ceiling;
  own planting slope; aliases to corn only for Ky/seed bushel weight/stress.
- Economic viability: **not established** (no fixed-seed run; provisional RMA profile).

## Stage index (section 3)

All stages are documented with their gate and evidence matrices in
[stages.md](stages.md):

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, aliasing | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | partially functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | partially functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | fully functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/corn_early.json`: GDD 10/30/1,250, planting
  Apr 10-May 25, harvest Sep 5-Oct 15, ceiling 195 bu/ac, spot 460c/bu,
  N reference 150 lb/ac, 33,500 seeds/ac, 0.955 stand.
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.corn_early`
  (`optimalDay: 115`, late `0.012`) and `#CALIBRATED_PLANTING_WINDOWS.corn_early`
  (day 105-125) are distinct from full-season corn.
- `src/farmbench/engine/yield.ts#waterStressCropIdFor` maps `corn_early` to `corn`
  for the Ky curve; `SEED_BUSHEL_CROP` maps it to corn for seed bushel weight.
- `src/farmbench/engine/varieties.ts#VARIETIES` has `corn_early_95rm`
  (92 RM, 1,150 GDD, 0.96 yield, 0.55 disease, 9,408c/ac seed).
