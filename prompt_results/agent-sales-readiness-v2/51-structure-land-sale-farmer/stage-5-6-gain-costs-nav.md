# Stages 5-6 - Gain/costs and NAV aggregation

## Stage 5 - Gain and costs
Trace `parcelCapitalGainCents` and `parcelClosingCostsCents`; do they change net
cash?

| Gate | Evidence | Class |
|---|---|---|
| Closing cost | `2%` of price (`parcel-transfers.ts:85-90`; `PARCEL_CLOSING_COST_PCT` documented at `land-water.md:15`) | source-verified |
| Net cash | `parcelSaleNetCashCents = quote - closing` (`parcel-transfers.ts:149-154`) | source-verified |
| Capital gain | `max(0, sale - basis)` (`parcel-transfers.ts:94-105`) | source-verified |
| Both used by sell_land | `leases.ts:1115-1120` | source-verified |
| Cash posted | `cash` debit `netCashCents`; `professional_fees` debit closing (`leases.ts:1122-1136`) | source-verified |
| Gain posted | `other_income` credit `capitalGainCents` (`leases.ts:1142-1150`) | source-verified |
| Loss posted? | **No** - land credited only `bookBasisCents = min(costBasis, salePrice)` (`leases.ts:1121,1137-1141`) | source-verified |

**Result: works for gains, defective for losses.** See LS-1: a sale below basis
posts nothing to a loss account while only part of the land basis is credited.

## Stage 6 - NAV aggregation
`collectRawSums` structures bucket: is structure value realizable at all
through a tool?

| Gate | Evidence | Class |
|---|---|---|
| Structures bucket | `structureNavBasisCents(structure)` + infrastructure + manure (`scoring.ts:584-590`) | source-verified |
| NAV basis | returns `fullResaleValueCents` (full-condition) when stamped (`scoring.ts:277-283`) | source-verified |
| Realizable? | yes, via `sell_structure` (`structures.ts:137`) | source-verified |
| Sale gross basis | condition-scaled `structureResaleValueAtCondition` (`structures.ts:122-129`) | source-verified |
| Basis mismatch? | **No in holding NAV**: `environmentalQuality` subtracts the full-to-resale write-down at par (`scoring.ts:286-299,320,371,645,700-722`), so the effective structures contribution is `resaleValueCents`; forced basis double-counts it (NEW-02) | source-verified |

**Result: realizable and consistently priced in holding NAV.** Structure value
can leave the NAV bucket through a tool, and the condition write-down is netted
through the environmental-quality bucket, so holding NAV matches the sale gross
basis. Only the normal commission/transport friction remains, plus the forced-
basis double write-down (NEW-02).
