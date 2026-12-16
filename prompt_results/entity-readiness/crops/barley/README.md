# barley - FarmBench individual-entity readiness audit

Entity: `barley` ("Barley (spring type)"). Prompt: `prompts/plan-prompt/crops-11-barley.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the malting/feed split is real and state-derived (protein
  9-12.5%, moisture <=13.5%, germination >=95%, cumulative quality >=0.75,
  Fusarium/DON rejection), N drives protein through `barleyProteinPctFromNitrogen`,
  and straw byproduct settlement exists. Field-vs-stored moisture and a
  plan/source spec discrepancy remain.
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
| 9 | Harvest execution and grading | partially functional |
| 10 | Sale economics | fully functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/barley.json`: 90 lb/ac seed, 0.85 stand,
  ceiling 95 bu/ac, 450c/bu feed bid, N reference 80, flags
  stubble/storage/`straw_yielding`, 48 lb/bu.
- `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` rejects protein
  outside the malting band, moisture > 13.5, germination < 95 and DON risk.
- `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`:
  `9.5 + (effectiveN - 60) x 0.022`, clamped 7-16%.
