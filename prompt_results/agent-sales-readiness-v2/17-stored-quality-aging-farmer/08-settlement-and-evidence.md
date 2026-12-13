# Stage 8 - Settlement and evidence: where storage-aging value lands

## What the loop needs

Losses from aging should appear in cash, NAV, ledger and persisted records so the season can be audited.

## Source trace

- **Cash at sale:** `src/farmbench/engine/markets.ts#sellSpotLot` and `settle_elevator` price the aged grade; the loss versus early sale is realized on the sale.
- **Nightly ledger loss:** `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` posts storage/heating loss to `inventory` (lines 767-779), and `realizedLossReport` reports the realized cents with `enablingTool` (lines 180-207).
- **NAV:** `src/farmbench/engine/scoring.ts#computeNav` reads inventory `valueCents` and cash; nightly shrink writes the value down, but the malting/feed regrade does not (F-17-04).
- **Persisted evidence:** `lot.storageQuality {storedYearIndex, storedDay, storageLossPct, ...}`, `lastMarketGradeAgeOrdinal`, notices (`SILO_HEATING`), and `harvestSummaries` rows.

## What works

The physical shrink loss is posted to the ledger and reported; the lot's storage record persists the entry date and loss share, so the aging is replayable.

## What is broken or missing

- NAV can lag realizable value for malting/feed lots (F-17-04).
- No persisted record says *which* grade ladder step was applied on which day; `lastMarketGradeAgeOrdinal` covers only one writer (F-17-03).

## Fix

Persist a single `lastGradeAge {ordinal, fromGrade, toGrade, source}` on the lot and include the storage realized-loss report in the season evidence.
