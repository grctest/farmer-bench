# Verification — nitrogen fertilizer (`fertilizer-n`)

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Static source audit only: no `bun test`, no full check chain, no live model provider and no dispatcher probe were run (no operator authorisation was supplied).

## Design docs read

All non-test Markdown files directly under `lat.md/` were read for this audit (`lat.md/tests/**` and `lat.md/.cache/**` excluded), plus `README.md` and `CHANGELOG.md`:

- `lat.md/crops.md`, `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/finance-night.md`, `lat.md/scoring.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`
- supporting docs: `architecture.md`, `simulation.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `crop-operations.md`, `finance.md`, `marketing-channels.md`, `events-markets.md`, `information-programs.md`, `compliance-trade.md`, `precision-agronomy.md`, `weather.md`, `glossary.md`, `error-model.md`, `persistence.md`, `persistence-formats.md`, `catalog.md`, `catalog-loaders.md`, `core-primitives.md`, `providers.md`, `public-api.md`, `api-barrels.md`, `runner-internals.md`, `runner-scripts.md`, `season-workflows.md`, `scripts-and-tooling.md`, `testing.md`, `validity.md`, `validity-evidence.md`, `engine-support.md`, `environmental-systems.md`, `community-welfare.md`, `design-decisions.md`, `flowers.md`, `livestock.md`, `livestock-systems.md`, `machinery-labor.md`, `operator-dashboard.md`, `spatial-internals.md`, `spatial-realism.md`, `state-seams.md`, `web-client.md`, `agent-memory.md`, `cli-and-operations.md`, `cli-commands.md`, `provenance-integrity.md`, `lat.md`.

## Prompt anchors

| Anchor | File | Symbol | Status |
|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | present | present | OK |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | present | present | OK |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | present | present | OK |
| `src/farmbench/engine/soil.ts#applyNutrients` | present | present | OK |
| `src/farmbench/engine/soil.ts#applyLime` | present | present | OK |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | present | present | OK |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | present | present | OK |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | present | present | OK |
| `src/farmbench/engine/varieties.ts#rankVarieties` | present | present | OK |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | present | present | OK |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | present | present | OK |
| `src/farmbench/engine/tick.ts#runTick` | present | present | OK |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | present | OK |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | present | OK |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | present | OK |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | present | present | OK |
| `src/farmbench/tools/registry-work-orders.ts` | present | present | OK |

## Additional symbols traced in this report

| Symbol | File:line | Live callers |
|---|---|---|
| `fertilizerNutrientApplication` | `src/farmbench/engine/fertilizer.ts:50` | `crop-operations.ts:573`, `spatial-nutrients-spray-health.ts:524` |
| `nitrogenRetentionForApplication` | `src/farmbench/engine/fertilizer.ts:31` | `crop-operations.ts:518` (`nitrogenRetentionEfficacyForOrder`) |
| `applyNutrients` | `src/farmbench/engine/soil.ts:690` | `crop-operations.ts:579`, `crop-completion-harvest.ts:928`, `diversified-enterprises.ts:1903`, `intercropping.ts:375`, `manure-storage.ts:1120`, `registry/manure.ts:708`, etc. (19 occurrences) |
| `applyFertilizerWorkOrder` | `src/farmbench/engine/crop-operations.ts:528` | `crop-completion.ts:1766` only |
| `applyZoneDECommit` | `src/farmbench/engine/crop-zone-commit.ts:1089` | `scheduler/index.ts:2678`, `scheduler/index.ts:1182` |
| `consumeFertilizerInventory` | `src/farmbench/engine/crop-operations.ts:798` | `crop-operations.ts:555` |
| `consumeFertilizer` | `src/farmbench/engine/crop-zone-commit.ts:2119` | `crop-zone-commit.ts:1877` |
| `acidificationPhDelta` | `src/farmbench/engine/soil.ts:1554` | `crop-operations.ts:589` (whole-field only) |
| `wetSpringRetentionFromHistory` | `src/farmbench/engine/nutrient-timing.ts:91` | **none** (dead helper) |
| `ureaIncorporationEfficacyFromHistory` | `src/farmbench/engine/nutrient-timing.ts:106` | **none** (dead helper) |
| `precipMmBeforeDay` | `src/farmbench/engine/nutrient-timing.ts:65` | only the two `*FromHistory` helpers |
| `productExpiryDay` | `src/farmbench/engine/state/storage-state.ts:216` | **no writer** in `src/` |
| `createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1407` | `registry/field-work.ts:611` (`fertilise_field`) |
| `placeInputOrder` | `src/farmbench/engine/input-market.ts:595` | `registry/inputs.ts:391` (`order_input`) |
| `deliverDueInputOrders` | `src/farmbench/engine/input-market.ts:1049` | `market-system.ts:1008` |

## Verification method

- File presence and symbol presence checked with `rg` over `src/farmbench`; each anchor above was confirmed present in the named file.
- Caller counts obtained by `rg -n "<symbol>" src/farmbench | wc -l`; "no writer"/"no caller" conclusions checked with full-tree searches.
- `lat.md/` references in the prompt were confirmed present (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-domains.md`).
- No state was mutated; `src/`, tests, catalogs, config and `lat.md/` were not modified.

## Summary

- Prompt anchors checked: 20, missing: 0, unexported/unreferenced: 0.
- Report symbols checked: all resolve; 2 helpers (`wetSpringRetentionFromHistory`, `ureaIncorporationEfficacyFromHistory`) have no production caller; `productExpiryDay` has no writer in `src/`.
- Runtime evidence: none (no probe authorised). All claims in the report are `source-verified` unless marked otherwise.
