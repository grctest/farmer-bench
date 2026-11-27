# Stage 6 — Sale and processing

Stage verdict: Fully supported by source — all pork outlets share the authoritative sale gate, caller price/weight/quantity are ignored, processor capacity is bounded, and receivables collect through Night.

## Scope

Compare `manage_livestock sell`/`auction`, `send_to_processing`, `collect product=pork unit=kg`, `sell_product product=pork`; curing via `process_livestock` -> `build_processing_line` -> `process_value_added_batch` -> `sell_product`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (auction/processor_delivery); `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_product`); `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | source-verified |
| Provider schema / fallback / aliases | `product`/`qty`/`unit`/`head` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; caller prices reported ignored | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | sale handlers call `livestockSaleGate`; processor handlers call `processorDeliverySlots`/`processorDeliveryAcceptance` | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`; `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances processing shelf life | source-verified |
| Persisted state / invariants | integer head/lot quantities; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_processor_queue`, `get_value_added_status` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate parity across live, auction, product, collect, and carcass outlets. Curing consumes a raw meat kg lot on an owned line and mints a graded `processed_*` lot settled by `settledLotPriceCents`.

## Negative / guard path

Blocked sales return `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CERTIFICATE_REQUIRED`, `WITHDRAWAL_BLOCKED` with enabling tools; processor overflow is published as deferred head, never silently accepted (`processorDeliveryAcceptance`); `send_to_processing` is carcass delivery, not value-added curing.

## Source citations

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#processorDeliveryAcceptance`
- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#processValueAddedBatch`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`

## Findings

No stage-specific finding.
