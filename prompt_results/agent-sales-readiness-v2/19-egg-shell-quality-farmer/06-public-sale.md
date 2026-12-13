# Stage 6 - Public sale: engine-derived quote and caller-price rejection

## What the loop needs

The egg sale must be reachable from the public tools, settle a real payment, and ignore caller-supplied prices or grades.

## Source trace

- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:477`) is called by `sell_product` (`src/farmbench/tools/registry/markets.ts:1049`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:1018`).
- Base quote: `livestockProductBaseQuoteCents(product)` -> `settledLotPriceCents` (687-693) with the persisted grade.
- Caller price keys `priceCents`, `priceCentsPerUnit`, `priceCentsPerKg`, `priceCentsPerHead` are ignored and echoed (`registry-livestock-sales.ts:193-201`, `488-490`, `1573-1575`); a caller `tankTempC` is also ignored on milk.
- Egg stages: `settlementStageMultiplier` (1238-1242) = certification x welfare x honey channel x (egg shell x housing).
- Range premium `eggHousingPremiumMultiplier` is state-derived from the herd facility, never from an argument.

## What works

The quote is engine-derived, the requested args are bounded, and the caller cannot pick a price, grade or premium. The result echoes the applied shell multiplier.

## What is broken or missing

The double grade discount (Stage 3) and the first-lot housing premium (Stage 4) both distort the settled price even though the caller has no influence.

## Fix

See F-19-01 and F-19-02.
