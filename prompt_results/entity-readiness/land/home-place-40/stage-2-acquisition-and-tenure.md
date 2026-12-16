# Stage 2 — Acquisition and tenure (`home_place_40`)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Buy path | `buy_land` (order 29) posts cash, mortgage (`term_loan`), parcel tenure `owned`, market value | Pass |
| Closing costs | `PARCEL_CLOSING_COST_PCT = 2`; `parcelClosingCostsCents` charges the buyer and `parcelSaleNetCashCents` deducts from the seller | Pass |
| LTV floor | `parcelMinimumDownPaymentCents` enforces `PARCEL_MAX_LTV_PCT`; a lower caller down payment is overridden and echoed | Pass |
| Capital gain | `parcelCapitalGainCents` floors the gain at zero; `revaluedLandQuoteCents` is a bounded annual mark | Pass |
| Tenure flips | Buyout terminates the lease and flips the parcel to owned | Pass |
| Features preserved | `fieldForParcel` builds a field without `parcelFeatures`; the starting field has them, an acquired field does not | **Gap (LAND-A)** |
| Buyout price | `startingLeaseBuyoutPricePerAcreCents` takes the minimum purchase price of *any* parcel (180,000¢ from the CRP strip), since `home_place_40` has none | **Gap (LAND-B)** |

Findings **LAND-A** (High) and **LAND-B** (Medium) are detailed in [findings-and-fixes.md](findings-and-fixes.md).
