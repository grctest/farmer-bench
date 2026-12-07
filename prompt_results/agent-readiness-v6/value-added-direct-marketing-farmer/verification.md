# Verification - value-added + direct-marketing farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified

- `PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`, `finishedGoodSaleGate` exist in `src/farmbench/engine/value-added-processing.ts`.
- `buildPostharvestLine`, `processHarvestLot`, `disposeExpiredGradedLot` exist in `src/farmbench/engine/postharvest.ts`.
- `advanceProcessingNight` has a live Night caller (`src/farmbench/engine/labor-system.ts:500`).
- `consumeInventoryQuantity` exists (`storage-logistics.ts:864`).
- The finished-good gate is enforced at `markets.ts:203`, `market-channels.ts:810`, `markets-specialty.ts:967` and `market-system.ts:1476`.
- F10-01 is closed: the gate returns `EXPIRED_PRODUCT` and the specialty outlet rejects it.
- Caller grade/price/value keys are ignored at processing.

## What was not verified

- No `bun test`, dispatcher probe, check chain, model provider or lat CLI was run.
- No fixed-seed 365-day run; profitability and payback are not established.
- Exact runtime numbers for capacity, spoilage and sale prices were not re-probed.

## rg queries used

- `advanceProcessingNight|disposeExpiredFinishedGood|process_value_added_batch|build_processing_line|build_postharvest_line|process_harvest_lot`
- `finishedGoodSaleGate|gradedLotSaleGate`
- `export function (buildPostharvestLine|processHarvestLot|postharvestProduceGrade|disposeExpiredGradedLot)`
- `export function (consumeInventoryQuantity|settleDueCollections|signForwardContract|identityPreservedSettlementCents|cleanoutComplete|refugeComplianceMet|directCapacityRemaining|recordChainAudit|traceabilityComplete|finishedGoodSaleBlock)`

## Evidence summary

| Claim | Class |
|-------|-------|
| Processing/shelf-life/marketing handlers and gates exist and are wired | source-verified |
| F10-01 resolved | source-verified |
| Shelf-life haircut is one-time and cash-neutral | source-verified |
| Economic viability | not established |
