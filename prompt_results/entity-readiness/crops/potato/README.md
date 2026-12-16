# potato - FarmBench individual-entity readiness audit

Entity: `potato` ("Potatoes"). Prompt: `prompts/plan-prompt/crops-12-potato.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the high 200 lb/ac N reference, root/row flags, 2,200 lb/ac
  seed pieces with a null final stand, 550 cwt/ac at 1,200c/cwt, crop-scoped
  `potato_planter_4row`/`potato_harvester_2row` rows, blight pressure and the
  harvest cure outcome are live. The cure is a static grade input, not a temporal
  clock, and the documented pollination identity is absent from the row.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | partially functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | partially functional |
| 10 | Sale economics | fully functional |
| 11 | Storage | partially functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/potato.json`: seed 2,200 lb/ac with
  `typical_final_stand_fraction: null` and an fs25 reference of 3,733 seed pieces/ha,
  ceiling 550 cwt/ac, 1,200c/cwt contract estimate, N reference 200,
  `pollination_effect: null`, flags root/row.
- `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` derives curing days and
  storability from soil temperature, delay, blight and quality at harvest.
- `src/farmbench/catalog/data/equipment.json` has `potato_planter_4row` and
  `potato_harvester_2row`.
