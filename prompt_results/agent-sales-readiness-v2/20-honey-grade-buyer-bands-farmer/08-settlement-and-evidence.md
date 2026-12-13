# Stage 8 - Settlement and evidence: where honey value lands

## What the loop needs

The honey check should land in cash and NAV, standing should move with real behaviour, and the evidence should be replayable.

## Source trace

- **Cash:** `sellLivestockProduct` posts the settled revenue; `sell_direct` adds the catalog channel premium as a separate balanced entry (`market-channels.ts:1029-1059`).
- **NAV:** sold honey lots are drawn down pro-rata and cash rises; `src/farmbench/engine/scoring.ts#computeNav` reads both.
- **Standing:** `recordBuyerSale`; apiary standing derives from settled/missed contracts and residue violations (`derivedApiaryBuyerStanding`) and is persisted by `withDerivedApiaryStanding` (`bees.ts:1867`).
- **Evidence:** harvest writes the honey lot grade and value (`registry-apiary-harvest.ts:377-390`), the chain audit records an extraction row (343-355), and `apiaryContracts` plus colony residue flags drive standing.

## What works

Cash, NAV and standing are all real, and standing is state-derived rather than a label.

## What is broken or missing

- The persisted standing written at harvest (`registry-apiary-harvest.ts:331-342`) omits `premiumPct` and `inspectionFrequency`, so the persisted record is not the full `BuyerStanding` and every reader must re-derive (F-20-03).
- Capacity and premium applied at sale are not echoed for reconciliation (F-20-02).

## Fix

Persist the full standing record (or a documented subset) and echo band/capacity/premium on the sale receipt.
