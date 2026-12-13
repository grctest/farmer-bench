# Stage 8 - Settlement and evidence: where milk-quality value lands

## What the loop needs

The milk check should be evidenced in cash, NAV and standing, and reconcile to the persisted quality the agent saw at collection.

## Source trace

- **Cash:** `sellLivestockProduct` posts the settled revenue through the ledger (`registry-livestock-sales.ts` sale block around 1500-1580); `sell_direct` adds a catalog channel premium as a separate balanced entry (`market-channels.ts:1029-1059`).
- **NAV:** milk inventory value is removed pro-rata to sold quantity (`registry-livestock-sales.ts:1313-1341`), cash rises, and `src/farmbench/engine/scoring.ts#computeNav` reads both.
- **Buyer standing:** `recordBuyerSale` after the sale; residue failures drop `livestock_buyer` standing by 10 (Stage 6 of the mycotoxin audit).
- **Evidence:** each milk lot persists `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`, plus `origin.herdId/day/yearIndex` (`registry-livestock.ts:2015-2032`); the sale result echoes `scc`, `milkFatPct`, `milkProteinPct`, `netPriceMultiplier`, `milkGrade`, `milkSpoilageShare` (`registry-livestock-sales.ts:1641-1648`).

## What works

The evidence is unusually good on the write side: collection-time truth is persisted on the lot and settlement echoes it. A replay cannot re-roll or reprice the lot.

## What is broken or missing

- The persisted truth is not published in observation before the sale (F-18-02), so the agent's expected check cannot be reconciled until after it has sold.
- There is no persisted dump/spoilage record on the lot (the shares are only in the sale result), so a cold-chain loss is not replayable from state.

## Fix

Publish the lot quality in observation and persist the applied dump/spoilage shares on the sale record.
