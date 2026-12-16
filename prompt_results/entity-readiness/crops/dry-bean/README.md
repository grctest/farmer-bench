# dry_bean - FarmBench individual-entity readiness audit

Entity: `dry_bean` ("Dry beans"). Prompt: `prompts/plan-prompt/crops-10-dry-bean.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: 105,000 seeds/ac, 2,000 lb/ac at 35c/lb, 60 lb/bu,
  `storage_sensitive`, the 35 C drying-air ceiling and the 22% severe-moisture
  gate are live; Sclerotinia is a shared host group with sunflower.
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
| 10 | Sale economics | fully functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/dry_bean.json`: GDD 10/30/1,100, 105,000 seeds/ac,
  0.875 stand, ceiling 2,000 lb/ac, 35c/lb, N reference 40, flag `storage_sensitive`.
- `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` = 35, consumed by
  `#maxDryingAirTempCForCrop` and the storage-risk view.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` shares
  `sclerotinia` with sunflower; `#sclerotiniaHarvestSettlement` consumes it.
