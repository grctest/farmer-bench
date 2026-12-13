# Stage 8 - Settlement and evidence: where quality value lands

## What the loop needs

The quality-driven value should land in cash/receivables/NAV/standing with persisted evidence.

## Source trace

- **Cash:** `src/farmbench/engine/markets.ts#sellSpotLot` posts the paid price; `settle_elevator` (`logistics.ts:1904-1945`) settles `paidQuantityBu x price` and persists the ticket; `settle_specialty_contract` pays the malting settlement.
- **Malting premium:** `MALTING_PREMIUM_CENTS_PER_BU` at `logistics.ts:1831` and `markets-specialty.ts:1555`.
- **NAV:** inventory value is the lot's `valueCents` (which carries `settledValueFactor`); cash moves through the ledger; `src/farmbench/engine/scoring.ts#computeNav` reads both.
- **Buyer standing:** `recordBuyerSale` on the sale paths; malting spec failure can also affect contract outcomes.
- **Evidence:** `harvestReport.proteinPct`/`testWeight` on the lot, `elevator.settlements` ticket records, `harvestSummaries` rows (`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`) with moisture/grade/test weight per field-year.

## What works

- Protein and test weight are persisted with the lot and summarized per crop-year; a malting premium reaches cash on the elevator and specialty paths.
- NAV sees the lot value factor at harvest, so quality changes the balance sheet as well as sale cash.

## What is broken or missing

- The positive malting premium has no evidence line on `sell_spot`; only the elevator ticket records it. A spot-sold malting lot leaves no receipt showing it was malting.
- `harvestSummaries` records test weight but not protein, so the year recap cannot show the protein outcome.

## Fix

Add `proteinPct` to `HarvestSummaryRecord` and include the malting band/premium on the spot sale receipt.
