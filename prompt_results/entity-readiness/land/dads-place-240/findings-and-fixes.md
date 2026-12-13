# dads_place_240 findings and fixes

All findings **source-verified**; no runtime probe. Severity: Critical / High / Medium / Low.

## DP-01 (Medium) - Ownership is economically out of reach inside a 365-day season

- **Where:** `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (cash gate 583-596; no financing args in the schema, 303-430); `src/farmbench/tools/registry/leases.ts#buy_land` (868-898); `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents` (63-82); `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (83), `#OPERATING_LINE_CENTS` (84).
- **Why:** `auction_dads_place_sale` (reserve 189,600,000¢) requires 193,392,000¢ cash at reserve; the mortgage route needs a 38,678,400¢ down payment. Opening liquidity is 15,000,000¢. Leasing (`create_lease`, 6,126,960¢/yr) is reachable, ownership is not. `bid_on_land_auction` has no financed variant even though `buy_land` does.
- **Fix:** accept a `financed`/`amountCents` pair on sale-lot wins and route them through the same `parcelMinimumDownPaymentCents` + `landMortgageLoanId` seam, or gate the sale lot until the farm's cash is sufficient; alternatively publish a rent lot for dads.
- **Positive regression:** a financed sale-lot win books land at cash paid, records one `land-mortgage-dads_place_240` term loan and never mints NAV (mirror `tests/unit/engine/enh-land-finance.test.ts`).
- **Negative regression:** an unaffordable bid still returns `INSUFFICIENT_FUNDS` with `requiredCents`/`cashCents` and no land mutation; a won lot stays un-re-winnable.

## DP-02 (Medium) - B+ soil class does not reach the field soil profile or the NAV soil-quality factor

- **Where:** `src/farmbench/tools/registry/leases.ts#soilTextureForClass` (150-154); `src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass` (47-51); `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (603-661), `#SOIL_QUALITY_CENTS_PER_ACRE` (429).
- **Why:** B+ and B both become `loam`, and the NAV soil-quality factor reads only nutrient ratios, so B+ ground differs from B only through `SOIL_CLASS_YIELD_MULT` (0.92 vs 0.85, `soil-grading.ts:65`). A fresh dads field from `createSoil('loam')` has N 52.5, P 18, K 130 against references 95/38/200, so the factor is 0.5588 and the parcel immediately books 240 × 8,000 × (0.5588 − 1) ≈ -847,158¢ of NAV write-down.
- **Fix:** seed class-aware nutrient/OM baselines for catalog acquisitions (or a `soilClass` term in the soil-quality factor), keeping one authority for the class premium.
- **Positive regression:** a B+ field shows a better nutrient prior (or smaller write-down) than a B field, and an A+ field better still.
- **Negative regression:** a C field is unchanged or worse and an absent-soil field stays neutral; the opening home field's NAV is bit-identical.

## DP-03 (High) - Mortgage obligation is a stale snapshot; capitalized interest is invisible to NAV

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` (964, the only writer of `mortgageBalanceCents`); `src/farmbench/engine/finance.ts#accrueTermLoanInterest` (512-568, nightly); `src/farmbench/engine/scoring.ts#computeNav` (861-865 excludes land-mortgage term loans from `termLoanDebt`; 1582-1585 counts `mortgageBalanceCents`); `src/farmbench/engine/finance/obligations-night.ts` (term-loan rows 143-153).
- **Why:** each Night adds interest to `land-mortgage-dads_place_240`, but `parcel.mortgageBalanceCents` never changes. NAV therefore understates liabilities by all accumulated interest (≈9.67M¢ in year 1 at 6.25% on a 154.7M¢ mortgage). At sale the grown balance is paid (`sell_land` 1191-1197), so cash settles correctly while interim NAV is wrong.
- **Fix:** derive the parcel obligation from `landMortgageLoans(state, parcelId)` in `outstandingObligationsCents` (or write the accrued balance back to the parcel each Night), keeping a single authority and no double count.
- **Positive regression:** after k nights, NAV obligations equal the sum of the term-loan balances and the parcel's principal, and `get_nav_breakdown` reconciles.
- **Negative regression:** after a sale/payoff the parcel and loan leave state and no residual obligation remains; an unfinanced parcel stays neutral.

## DP-04 (Medium) - Sale-lot auction responses publish total cents under per-acre names

- **Where:** `src/farmbench/engine/lease-engine.ts#LeaseAuctionResult` (897-906), `#settleLeaseAuction` (909-980); `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (437-443, 465-491, 577-579, 656-675) vs the preview conversion in `#get_land_auctions` (261-272).
- **Why:** sale lots pass the total reserve and total bid into the unit-agnostic settlement, and the result is spread into the response unchanged. `topNeighbourBidCentsPerAcre` is ~189.6M¢ in the bid response but ~790,000¢ in the preview for the same lot; `bids[].bidCentsPerAcre` and `clearingBidCentsPerAcre` are likewise totals.
- **Fix:** normalize the settlement result to per-acre before publishing sale-lot fields (divide by acres), or rename the sale-lot fields to `...Cents`.
- **Positive regression:** for `auction_dads_place_sale`, every `*CentsPerAcre` field divided by acres equals its total counterpart, and the preview and bid response agree.
- **Negative regression:** rent lots keep the same numbers as today.

## DP-05 (Low) - Sale lot publishes an unlabelled rent-based engine reserve

- **Where:** `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (182-260); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (791-813).
- **Why:** the dads lot shows `engineReserveCentsPerAcre` ≈ 25,529¢ next to the real 790,000¢/ac gate. That figure is a cap-rate rent reserve for rent lots, not a sale valuation, and nothing marks it advisory for sale lots.
- **Fix:** omit or rename `engineReserveCentsPerAcre` for sale lots (e.g. `rentBasisReserveCentsPerAcre`, `advisoryOnly: true`), as the code comment already intends.
- **Positive regression:** a sale lot exposes exactly one authoritative reserve field.
- **Negative regression:** rent lots keep both values.

## DP-06 (Low) - Cost basis prefers catalog list price over the recorded purchase basis

- **Where:** `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents` (113-136); `src/farmbench/tools/registry/leases.ts#sell_land` (1146-1172).
- **Why:** a parcel won at a discounted auction reserve is later sold with basis = catalog price + closing, so the capital gain (and thus `other_income`, tax) is understated; the dads reserve equals catalog today, so the bug is latent.
- **Fix:** prefer the recorded `marketValueCents`/purchase basis, falling back to catalog only when no basis was recorded.
- **Positive regression:** a parcel bought for 6.3M (test-underpriced lot) and sold at a revalued quote reports the true positive gain.
- **Negative regression:** a parcel with no recorded basis still prices from catalog.

## DP-07 (Low) - Planting-rotation helpers have test-only callers

- **Where:** `src/farmbench/engine/field-history.ts#plantingRotationQuality` (660-679), `#withPlantingHistoryQuality` (685-701); live authorities `src/farmbench/engine/agronomy.ts` (1992-2005), `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (640).
- **Why:** the exported helpers are exercised only by tests, while the live management-quality path uses `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor`. Presenting them as the planting path in docs is drift.
- **Fix:** document them as test/seeded-history utilities (or wire them), and cite the live authorities in `lat.md`.
- **Positive regression:** a doc/test asserts the live path's symbols.
- **Negative regression:** no caller of the helper gains a second penalty.
