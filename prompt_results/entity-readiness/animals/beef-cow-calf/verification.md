# Verification — beef cow-calf audit

## Scope
Wrote only to `prompt_results/entity-readiness/animals/beef-cow-calf/`. No source/tests/config/`lat.md/`/golden/other audit folders modified. No `bun test`, no check chain, no live model, no dispatcher probe.

## Evidence classes
- **source-verified**: direct reads of `animals.json`, `products/livestock.json`, `catalog/animals.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-followups.ts`, `engine/{livestock-ration,livestock-breeding,livestock-genetics,livestock-nutrition,livestock-growth,livestock-cohorts,livestock-sale-gate,livestock-processing,livestock-health,livestock-disease,livestock-welfare,care,routine-husbandry,livestock-tick,ledger,scoring,tick,observe}/**.ts`, non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed (pure helper)**: `bun -e` confirmed `evaluateRation('beef_cow_calf',['hay','mineral-mix'])` completeness, `heatIntakeFactor(38)=0.7`, and `SPECIES_GROWTH_CURVES.beef_cow_calf` = 35/250/550/650 kg, 540 d, FCR 6, replacement 0.15, lifespan 2920.
- **source-derived arithmetic**: 283 d gestation and 343 d interval fit inside 365 d.
- **not re-probed**: dispatcher paths, in-run calving, colostrum/dystocia outcomes, profitability.

## Notes
No seed/ruleset recorded for a dispatcher run (none performed). No runtime success claimed for tool paths.
