# oats - FarmBench individual-entity readiness audit

Entity: `oats` ("Oats"). Prompt: `prompts/plan-prompt/crops-05-oats.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: catalog row, 2.5 bu/ac seed converted at the 32 lb/bu oats
  weight, 1,100 GDD at a 4.4 C base, 90 bu/ac ceiling, 400c/bu, straw-bedding
  byproduct and shared storage/sale gates are live.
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

- `src/farmbench/catalog/data/crops/oats.json`: GDD 4.4/29/1,100, Mar 20-Apr 25,
  harvest Jul 5-25, ceiling 90 bu/ac, 400c/bu, N reference 60, 2.5 bu/ac seed,
  0.85 stand, 340 L/ha, flags stubble/storage/`straw_yielding`.
- `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS.oats` = 32.
- `src/farmbench/engine/crop-completion-harvest.ts` mints a `straw-bedding`
  straw lot at harvest when straw is recovered.
