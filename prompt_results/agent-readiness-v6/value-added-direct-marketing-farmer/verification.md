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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed):

- **F10-02 (Confirmed, Low)** - `finishedGoodSaleGate` still blocks only on the persisted `batch.spoiled` flag (`value-added-processing.ts:443`), which is set exclusively in the Night pass (`:931-938`, called from `labor-system.ts:500`). A lot past its shelf life during the day is still saleable.
- **F10-01 (Confirmed resolved)** - the specialty outlet rejects any non-null finished-good block for `processed_*` lots (`markets-specialty.ts:966-984`), and the same gate is enforced at `markets.ts:203`, `market-channels.ts:810` and `market-system.ts:1476`.
- **One-time, cash-neutral write-down (Confirmed)** - expiry is guarded by `!batch.spoiled` and the ledger posts exactly the haircut (`value-added-processing.ts:933-996`).
- **Caller price/grade ignored (Confirmed)** - `ignoredArgs` at `value-added-processing.ts:133-138`; output value derives from the source lot's booked value plus cost (`:764-773`).

No new defect was found in the processing/shelf-life/marketing path. What could not be re-verified: runtime capacity, spoilage timing and prices; 365-day economics.

Queries used in this pass: `finishedGoodSaleGate|FinishedGoodSaleBlock|spoiled|shelfLife` over `src/farmbench/engine/value-added-processing.ts`; `finishedGoodSaleGate\(` over `src/farmbench/**/*.ts`; `function activeProcessingBatches`.

Evidence-class summary: every enhancement claim is **source-verified** (file:line); none is committed-artifact, runtime-probed or historical. Runtime remains "not re-probed".
