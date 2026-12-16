# Findings and fixes - flower bouquet value-added

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; seed convention `--seed 1`.

## Medium

### F61-1 - Processing intake bypasses the shared unsound-lot block
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`:887-1190`) checks graded-lot expiry (`:903-908`) and herd withdrawal (`:940-949`) but never calls `lotConsumptionBlock`.
- The output inherits the source grade (`:1120-1125`) and `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`:157-260`) gates only spoilage/expiry/traceability/withdrawal, so an unsound/cull source can be sold as a finished good at the cull haircut.
- Fix: call `lotConsumptionBlock(source, clock, ...)` at intake and return its code/enabling tool.

## Low

### F61-2 - Finished-good register price is a code literal
- `PROCESSING_LINES[...].salePriceCentsPerKg` (`:56-196`) is the only price authority for `processed_*`; no catalog row or provisional register entry exists, and `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:398`) is a literal 25 c/min.
- Fix: add catalog/provisional-register rows with provenance so the price is tracked and calibratable.

## Passing checks (no finding)

- `bouquet`/`wreath`/`dried_flowers` lines exist and are buildable (`PROCESSING_LINES:157-195`; `buildProcessingLine` caller `tools/registry/value-added-processing.ts:101`).
- Source grade is preserved into the output and the sale price (`:1120-1128`; `markets.ts:193-201`).
- `finishedGoodPriceCentsPerKg` has live sale/observation callers (`markets.ts:172`; `market-channels.ts:515`).
- Expiry blocks the sale and the Night write-down is cash-neutral (`finishedGoodSaleGate:625-666`; `advanceProcessingNight:1196-1305`, caller `labor-system.ts:533`).
- Disposal is once-keyed and posts the disposal cost (`disposeExpiredFinishedGood:1308-1381`).
- Caller price aliases ignored on both sale paths (`IGNORED_SALE_PRICE_ARGS`, `FINISHED_GOOD_PRICE_ARGS`).
