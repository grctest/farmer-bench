# Verification — broiler audit

## Scope
Wrote only to `prompt_results/entity-readiness/animals/broiler/`. No source/tests/config/`lat.md/`/golden/other audit folders modified. No `bun test`, no check chain, no live model, no dispatcher probe.

## Evidence classes
- **source-verified**: direct reads of `animals.json`, `products/livestock.json`, `catalog/animals.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/registry/poultry.ts`, `engine/{poultry,livestock-ration,livestock-growth,calibrated-livestock,livestock-depth,livestock-tick,livestock-health,livestock-disease,livestock-welfare,livestock-cohorts,livestock-sale-gate,livestock-processing,care,routine-husbandry,predation,ledger,scoring,tick,observe,labor-system}/**.ts`, and non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed (pure helper)**: `bun -e` probe of `broilerPhaseForAge` (21/22/42/43 → starter/grower/grower/finisher), `weightAtAgeKg('broiler',63)=3.5`, `heatIntakeFactor(38)=0.7`, `evaluateRation` broiler phase behavior.
- **not re-probed**: dispatcher paths, Night settlement, fixed-seed 365-day run, second-batch reuse, profitability.

## Notes
- No seed/ruleset/selection recorded for a dispatcher run because none was performed.
- No runtime success claimed for any tool path.
