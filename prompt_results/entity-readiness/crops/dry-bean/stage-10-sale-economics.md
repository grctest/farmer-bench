# Stage 10 - Sale economics by quality grade

**Verdict: Fully functional.** Every outlet prices a dry-bean lot from persisted truth in c/lb, grade and splits/FM docks apply, and caller prices are discarded. One Low unit-label note (DRY-06).

## Claim under test

Spot reference 35 c/lb; channels `spot_elevator`, co-op contract, `direct_csa`, `food_hub`. `GRADE_DISCOUNTS`, `settledLotPriceCents` and `buildSettlementTicket` must apply at every outlet; caller price must be ignored; freight, shrink and moisture dockage must be charged; a lower grade or wetter lot must earn less; `contractSettlementMode` and `CONTRACT_FALLBACK_FACTOR = 0.8` must handle an unsigned lot without minting.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Spot reference and unit | Present | `dry_bean.json` 35 c/lb; `marketPriceUnit('dry_bean')` returns `bu` (no override), but `sell_spot` converts the catalog unit price to the lot unit (DRY-06) | source-verified |
| One quote authority | Live | `settledLotPriceCents` at spot, direct, specialty, elevator, limit | source-verified |
| Caller price ignored | Live | `sell_spot` rejects price args; `settle_elevator` echoes; `sellSpotLot` uses the canonical quote unless state-derived | source-verified |
| Grade affects cash | Live | `GRADE_DISCOUNTS` via `qualityAdjustedPriceCents`; sample/US No. 2 haircuts | source-verified |
| Splits / FM dock | Live | `dryBeanDockCentsPerLb` in `settledLotPriceCents` | source-verified |
| Wet lot earns less | Live | Moisture dock + 22% zero-payable refusal + `high moisture` grade | source-verified |
| Buyer standing | Live | `spotQuoteForLot` applies the reputation score; destination standing once in `sell_spot`; blacklist refusal | source-verified |
| Lien gates | Live | `lienSaleGuard`/`lienSaleStatusForLot` at every outlet | source-verified |
| Contract fallback | Live | `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR`; dry_bean is in `CONTRACT_DISCOUNTED_CROPS` (non-strict, so `spot_fallback` is authorised and the readout agrees) | source-verified |
| Food-grade programme | Present | `SPECIALTY_PROGRAMME_TERMS.food_grade_dry_bean` (90 c/bu premium, dry-bean-only, documents incl. grade certificate) | source-verified |

## Trace

- Spot: `sell_spot` -> `sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` -> ledger.
- Direct: `sell_direct` -> `market-channels.ts` -> `settledLotPriceCents`.
- Specialty: `sell_specialty` -> identity gates -> settlement.
- Elevator: `haul_load`/`sell_spot scheduleHaul` -> `settle_elevator` -> `buildSettlementTicket`.
- Persisted: lot value/grade, ledger, contracts.

## Notes

- DRY-06 (Low): the quote-unit label is `bu` while the lot is `lb`; ordinary sales compensate, but unit-checked readers such as `counterpartySalePriceCents` fail closed. Fix by adding `dry_bean: 'lb'` to `MARKET_PRICE_UNITS`.
