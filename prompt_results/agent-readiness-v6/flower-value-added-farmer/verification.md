# Verification - flower value-added farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG.
- Every prompt-cited symbol resolved before use: `PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `rawInputProductId`, `rawLotQuantityKg`, `MAX_PROCESSING_BATCHES`, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, `advanceProcessingNight`, `SHELF_LIFE_SPOILAGE_SHARE`, `GRADED_LOT_ID_SUFFIX`, `valueAddedAlerts`, `postharvestAlerts`, `finishedGoodSaleGate`, `finishedGoodPriceCentsPerKg`, `FinishedGoodSaleBlockWithSpoilage`, `VALUE_ADDED_PENDING_EXPIRY_DAYS`, `finishedGoodSaleBlock`, `traceabilityComplete`, `recordChainAudit`, `assertValueAddedState`, `assertHistoryAndGradedLots`, `assertCertifications` - all present.
- Fixed context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no tests, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used); runtime-probed (none); historical (prompt leads).

## Sources read

- `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/enterprise-economics.md`, root `README.md`.
- Source: `value-added-processing.ts`, `value-added-processing` registry, `postharvest.ts`, `storage-logistics.ts`, `observe-alerts.ts`, `food-safety.ts`, `chain-audit.ts`, `flower-contract.ts`.

## Limits and notes

- The prompt's "no bouquet/wreath/dried product ids" premise is stale: `PROCESSING_LINES` publishes all three flower lines and batches mint `processed_bouquet`/`processed_wreath`/`processed_dried_flowers`.
- VA-05 is confirmed resolved (`processedFromLotId` = raw source lot id); VA-06 reproduces; VA-04 remains half-resolved (packaging cost only).
- Prompt-named map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) are absent from the current tree; recorded as an index gap.
- No EIO environment failures occurred.
