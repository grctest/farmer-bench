# Verification — feedlot cattle audit

## Scope
Wrote only to `prompt_results/entity-readiness/animals/feedlot-cattle/`. No source/tests/config/`lat.md/`/golden/other audit folders modified. No `bun test`, no check chain, no live model, no dispatcher probe.

## Evidence classes
- **source-verified**: direct reads of `animals.json` (animals + manure facilities), `products/livestock.json`, `catalog/animals.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock.ts`, `engine/{livestock-ration,livestock-growth,calibrated-livestock,livestock-cohorts,livestock-sale-gate,livestock-processing,manure-management,livestock-health,livestock-disease,livestock-welfare,care,routine-husbandry,livestock-tick,ledger,scoring,tick,observe}/**.ts`, `tools/registry/{housing,markets,animal-care}.ts`, non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed (pure helper)**: `bun -e` confirmed `cattlePhaseForAgeDays` cut-offs (90/91/365/366), `cattlePhaseGainFactor('starter','finisher')=0.6`, `weightAtAgeKg('feedlot',180)=650`, `beefCarcassGrade` finished→`prime` vs grass-only→`standard`.
- **not re-probed**: dispatcher paths, facility buy rejection, carcass cash comparison, profitability.

## Notes
No seed/ruleset recorded for a dispatcher run (none performed). No runtime success claimed for tool paths.
