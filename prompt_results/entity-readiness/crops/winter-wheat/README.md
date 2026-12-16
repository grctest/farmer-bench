# winter_wheat - FarmBench individual-entity readiness audit

Entity: `winter_wheat` ("Winter wheat"). Prompt: `prompts/plan-prompt/crops-04-winter-wheat.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
horizon 365 days (and a 730-day cross-year note). No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the autumn establishment, vernalization gate, costs and
  persistence are live; the harvest and sale are **unreachable in a 365-day run**
  because `year_offset: 1` puts the window in the next crop year.
- Economic viability: **not established** for the same horizon reason.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather, vernalization | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | partially functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | not functional (365-day horizon) |
| 9 | Harvest execution and grading | not reachable in 365 days |
| 10 | Sale economics | not reachable in 365 days |
| 11 | Storage | not reachable in 365 days |
| 12 | Unsellable output | fully functional (guarded) |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/winter_wheat.json`: GDD 0/25/1,650 with
  `vernalization_included: true` (only crop), planting Aug 25-Oct 5, harvest
  Jul 5-20 with `year_offset: 1`, ceiling 80 bu/ac, spot 600c/bu, N reference
  90 lb/ac, 1.35M seeds/ac, 0.85 stand, 308 L/ha.
- `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` publishes
  `winter_wheat: 730`; `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`
  returns it and `src/farmbench/tools/registry-work-order-harvest.ts` refuses with
  `year-offset harvest is unreachable in a 365-day run`.
- `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` = 600,
  enforced by `#stageForStandGdd`.
