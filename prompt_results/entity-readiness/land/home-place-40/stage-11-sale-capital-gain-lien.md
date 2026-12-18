# Stage 11 — Sale, capital gain and lien (`home_place_40`)

Verdict: **Partially functional**. The sale path is one-shot, lien-guarded, engine-priced and removes the parcel from every NAV input; but a parcel mortgage balance can outlive its repaid loan (HP40-04) and a loss sale leaves residual basis in the ledger land account (HP40-14). Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_land` (29.2, `M/A/E`) | always visible; `dry_run` supported | inline | posts ledger, filters `land.parcels` and `fields`, pays off `landMortgageLoans`, clears CRP key/cover duty | deferred gain pass at Night (`tax.ts#applyPendingLandSaleGains`) | leased parcels refused; growing stand refused with `CROP_STAND_BLOCKS_SALE` and enabling tools; second sale `UNKNOWN_PARCEL` | result reports quote, basis, gain, closing, net cash, payoff, ignored args | see below | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`sell_land`) | source-verified |
| Reachable | lien guard first | `lienSaleGuard(applications, parcelId)` | `lienSaleDecision` | none | none | pledge markers in `programsState.applications` | refusal `SALE_REQUIRES_LIEN_RELEASE` names `pay_off_lien` until a payoff is posted, then `release_lien` | blocks before any cash moves | `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Effective | pricing | engine quote only | `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelClosingCostsCents`, `parcelSaleNetCashCents` | bounded 3%/yr revaluation; gain floored at 0 | Night reclassification of the gain to the capital-gains account when held long enough | caller `salePriceCents`/`costBasisCents` ignored and echoed | `get_nav_breakdown` and `assetSales` show owned quotes only | cash = net − mortgage payoff; `professional_fees` closing; `term_loan` payoff; `land` credit `min(basis, quote)`; `other_income` gain | `src/farmbench/engine/parcel-transfers.ts#parcelSaleQuoteCents`, `#parcelCostBasisCents`, `#parcelCapitalGainCents`, `#parcelClosingCostsCents`, `#parcelSaleNetCashCents` | source-verified |
| Settled | NAV removal | `computeNav`, `computeDetailedNav`, `forcedLiquidationBreakdown` | `landMarketValueCents` folds only `state.land.parcels`; parcel gone → asset gone | obligations read the same parcel list | covenant pass scores the post-sale NAV | no parcel with that id remains | `assetSales.parcels` no longer lists it | gain posts once; parcel cannot be sold twice | `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `#forcedLiquidationBreakdown` | source-verified |

## Balancing check (source arithmetic)

`cashProceeds = netCash − mortgagePayoff`, with `netCash = quote − closing`. Ledger debits: `cashProceeds + closing + mortgagePayoff = quote`; credits: `bookBasis (= min(basis, quote)) + capitalGain (max(0, quote − basis)) = quote`. Balanced in both the gain and the loss case.

## Findings

- **HP40-04 (High, cross-ref stage 2)** After a mortgage term loan is repaid (`src/farmbench/engine/finance.ts#repayTermLoan`), `LandParcelState.mortgageBalanceCents` is unchanged, so `outstandingObligationsCents` keeps subtracting a debt that no longer exists. The sale path itself uses the live `landMortgageLoans`, so the payoff is correct; the *pre-sale* NAV is not.
- **HP40-14 (Low)** When the sale quote is below the recorded cost basis, `bookBasisCents = min(costBasis, quote)` credits less than the land account holds (purchase price + closing), and no `losses` leg is posted. NAV is right (it reads parcels), but the ledger land account keeps a residual asset forever. Fix: debit `losses` for `basis − quote` (or credit the full recorded land basis and balance with a loss leg).

No lien bypass: pledged parcels are refused before pricing, and an unpledged parcel is never blocked.
