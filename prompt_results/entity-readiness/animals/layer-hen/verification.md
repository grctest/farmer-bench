# Verification - layer hen

## What was checked, and how

- Source-first read of all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- Direct reads of current source for every symbol cited in the stage documents: `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`/`HERD_MIN_CAPACITY_CAPS`/`buyLivestock`, `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`/`WORKING_DOG_CAP`, `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`/`evaluateRation`, `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`, `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`/`livestockSaleGate`, `src/farmbench/engine/poultry.ts` (constants and exported functions), `src/farmbench/engine/livestock-disease.ts#POUTRY_HPAI_ANNUAL_RISK`, `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`/`eggPremiumMultiplierFor`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`.

## What was NOT checked

- No `bun test`, no full check chain, no live model provider, no dispatcher probe (not authorised).
- Settlement magnitudes (egg premium at outlet, spent-hen realized price, HPAI indemnity, manure persistence across a phase) are source-shaped but unproven at runtime.

## Reproduce the audit

1. Read the prompt `prompts/plan-prompt/animals-01-layer-hen.md`.
2. Read the same source symbols listed above.
3. Compare each stage document's evidence matrix row-by-row.
4. Treat any "unproven" row as an open technical question, not a pass.

## Evidence classes

source-verified (current code read) - committed-artifact (shipped JSON/doc) - runtime-probed (none) - historical (prompt/changelog note).
