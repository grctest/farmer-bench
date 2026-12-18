# Stage 6 - Settlement coupling: does the elevator pay the regraded value?

**Question:** does the elevator price use the regraded value, not the original harvest grade?

## The live chain

1. Nightly aging writes `lot.grade` ([src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts)).
2. `effectiveGradeForLot(lot)` reads the persisted `lot.grade` plus lot-carried refusal/bruise/chilling/DON/mycotoxin truth ([src/farmbench/engine/drying.ts#effectiveGradeForLot](../../../src/farmbench/engine/drying.ts), ~1382-1473). It does not re-read a harvest snapshot.
3. `spotQuoteForLot` uses that grade with the market price and buyer standing, then calls `settledLotPriceCents` ([src/farmbench/engine/markets.ts#spotQuoteForLot](../../../src/farmbench/engine/markets.ts), ~843-928).
4. `settledLotPriceCents` applies the canonical grade haircut to the market quote and clamps the payable to `min(lot book value, grade-adjusted quote)` (finished goods excepted) ([src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts), ~476-718, clamp at ~698).
5. `sellSpotLot` re-derives the authoritative quote before posting and refuses to settle at a caller price ([src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts), ~1014-1039; `UNPRICED_CROP` at ~1027-1031).
6. `settle_elevator` uses `effectiveGradeForLot` and the same `settledLotPriceCents`, then builds a settlement ticket and posts cash ([src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts), ~1741-1794 and ~1992).

The canonical grade table is one object, [src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS](../../../src/farmbench/engine/grade-discounts.ts), re-exported as `CANONICAL_GRADE_DISCOUNTS`.

## Payable price by grade (probe)

Book value 500 c/bu, market 500 c/bu, 1,000 bu:

| grade | payable c/bu | vs US No. 1 |
| --- | --- | --- |
| US No. 1 | 500 | - |
| US No. 2 | 490 | -10 |
| US No. 3 | 475 | -25 |
| high moisture | 440 | -60 |
| malting | 500 | 0 |
| feed | 440 | -60 |
| sample | 425 | -75 |

The ladder is real and reaches the payable price. Malting carries no discount, which is why a malting -> feed regrade (12%) is the largest specialty loss.

## Caller-supplied prices are rejected

- `sell_spot` returns `INVALID_SALE` / `CALLER_PRICING_IGNORED` with the offending keys when any caller price alias is present ([src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries](../../../src/farmbench/tools/registry/markets-tool-sell-spot.ts), ~249-261); the alias set is [src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS](../../../src/farmbench/engine/markets.ts).
- `settle_elevator` echoes `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` in `ignoredArgs` ([src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts), ~2108-2111).
- `dry_batch` ignores `rateCentsPerBu`, `dryingTempC`, `capacityBuPerHour`, `fuelLitresPerBu`, `exposureHours` and says so ([src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1225-1231); the rate comes from `dryingRateCentsPerBu` and the air temperature from persisted dryer state.
- A `sample`-grade lot always settles at the engine quote, and a non-state-derived caller price is replaced by it ([src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts), ~1032-1039).

## What is broken

No settlement defect was found. Two properties are worth stating explicitly because they shape the strategy:

- **The book-value cap is asymmetric.** A downgrade always cuts cash (the quote falls below book), but a recovery only pays up to the booked value. When the market quote is above the lot's book value, drying and regrading recover nothing in cash. Book value is set at harvest ([src/farmbench/engine/harvest.ts#harvestToInventory](../../../src/farmbench/engine/harvest.ts)) and shrinks proportionally with quantity, so its per-unit value stays constant. This is anti-mint by design ([src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts)), but the agent is never told that grade recovery is capped by book.
- **Sample grade is a hard ceiling.** Once mycotoxin risk or the persisted grade reaches sample, no drying, premium or caller mark can lift it at any outlet ([src/farmbench/engine/drying.ts#effectiveGradeForLot](../../../src/farmbench/engine/drying.ts), [src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts)).

## How to fix

- Add the book-value cap and the sample ceiling to the sale tool description and to `SaleableLotObservation` (e.g. `payableBasis: 'lot-value' | 'market-grade'` already exists as `spotQuoteSource`; expose `bookValuePerUnitCents` and `recoveryCappedByBook: boolean`).
- No code change is required for the coupling itself.

**Evidence:** [src/farmbench/engine/markets.ts#spotQuoteForLot](../../../src/farmbench/engine/markets.ts), [src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts), [src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts), [src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts), [src/farmbench/engine/drying.ts#effectiveGradeForLot](../../../src/farmbench/engine/drying.ts). Docs: `lat.md/enterprise-economics.md#Chains and sale paths` names `settledLotPriceCents` as the engine authority.
