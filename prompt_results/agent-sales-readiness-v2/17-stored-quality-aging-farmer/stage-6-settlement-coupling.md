# Stage 6 — Settlement coupling

Question: does the elevator price use the regraded value, not the original harvest grade?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Quote chain | `markets.ts#spotQuoteForLot` (763) | Builds the quote from market state and `effectiveGradeForLot(lot)` (785). | source-verified |
| Grade gate | `drying.ts#effectiveGradeForLot` (970) | Reads persisted `lot.grade` plus refusal/bruise/chilling caps. | source-verified |
| Settlement | `markets.ts#sellSpotLot` (851, 946) | Validates against the engine quote; sample grade settles at engine quote. | source-verified |
| Caller price rejection | `markets.ts#sellSpotLot` | Caller prices above 2× quote are overridden unless marked state-derived. | source-verified |
| NAV/value | `market-sale-paths.ts#settledLotPriceCents` | Payable price is the lower of booked value and quote; grade discounts apply. | source-verified |

## Trace

The sale grade is not the harvest label: it is `effectiveGradeForLot` applied to the persisted
lot after any nightly or drying regrade. A downgrade therefore cuts payable cash, and an
upgrade from drying raises it. Caller-supplied prices cannot override the engine quote on the
ordinary spot path.

## Verdict: Functional

The one asymmetry is that a downgrade on the malting/feed branch may not shrink the lot's booked
value (F17-4), so the realized cash can fall while NAV book value lags one tick.
