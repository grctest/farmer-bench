# Verification — laying hen audit

## Scope compliance
- Wrote only to `prompt_results/entity-readiness/animals/layer-hen/`. No source, tests, config, `lat.md/`, golden/reference or other audit folders modified.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe executed.

## Evidence classes used
- **source-verified** — direct reads of `src/farmbench/catalog/data/animals/animals.json`, `catalog/animals.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/registry/poultry.ts`, `engine/{poultry,livestock-ration,livestock-growth,calibrated-livestock,livestock-tick,livestock-detail-tick,livestock-health,livestock-disease,livestock-welfare,livestock-cohorts,livestock-sale-gate,livestock-processing,care,routine-husbandry,predation,housing,grazing,ledger,scoring,tick,observe}/**.ts`, and `lat.md/*.md`, `README.md`, `CHANGELOG.md` where present.
- **runtime-probed (pure helper, no dispatcher)** — commands actually run:
  1. `bun -e` import `weightAtAgeKg`, `SPECIES_GROWTH_CURVES`, `evaluateRation`, `broilerPhaseForAge`, `cattlePhaseForAgeDays`, `cattlePhaseGainFactor`, `heatIntakeFactor`, `eggPremiumMultiplierFor` (after importing `engine/grazing.ts` to avoid a TDZ ordering artifact) → layer market/mature 2, weight@126 2; layer ration complete=1 vs grain-only 0.7; freerange premium 1.12 / confinement 1; heat 35 °C@80 % RH = 0.813, 38 °C = 0.7.
  2. Direct imports of `engine/housing.ts` without first loading `grazing.ts` produced `ReferenceError: Cannot access 'HOUSING_GUIDE_MATRIX' before initialization` — a module-init-order hazard worth noting (Low).
- **not re-probed** — all dispatcher/season/Night runtime behavior and 365-day profitability.

## Gaps explicitly acknowledged
- No fixed seed recorded for a dispatcher run (none performed).
- No claim of runtime success for any tool path.
- Economic viability not asserted; technical support only source-derived.
