# Verification - mixed flower + oilseed sunflower farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG.
- All prompt-cited symbols were resolved before use: `CROP_IDS`, `varietiesForCrop`, `rankVarieties`, `seedRateSeedsPerAcre`, `floweringHeatYieldFactor`, `recordCropPlan`, `withFieldHistory`, `rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex`, `createLaborSystem`, `dailyLaborCycle`, `runScheduler`, `applyCropWorkOrderCompletion`, `performanceScore`, `consumeInventoryQuantity`, `isRootWeightUnit`, `rawLotQuantityKg`, `harvestedYield`, `processHarvestLot`, `settledLotPriceCents`, `identityPreservedSettlementCents`, `cleanoutComplete`, `buyerStandingBlock`, `buildObservation`, `domainObservationAlerts`, `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync`, `assertStateInvariants` - all present.
- Fixed context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no tests, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used as current proof); runtime-probed (none); historical (prompt leads, re-checked).

## Sources read

- `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/enterprise-economics.md`, root `README.md`.
- Source: `catalog/schemas.ts`, `varieties.ts`, `varieties.json`, `crop-quality.ts`, `field-history.ts`, `crop-plan.ts`, `nav.ts`, `crop-zones.ts`, `crop-completion.ts`, `postharvest.ts`, `value-added-processing.ts`, `storage-logistics.ts`, `markets.json`, crop JSON.

## Limits and notes

- Prompt-named map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) are absent from the current tree; recorded as an index gap, not a source finding.
- MX-04 is confirmed resolved; MX-05 holds only for whole-field lots; MX-07 (no flower NAV line) reproduces.
- No EIO environment failures occurred.
