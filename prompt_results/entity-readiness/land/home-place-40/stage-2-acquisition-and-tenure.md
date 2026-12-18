# Stage 2 — Acquisition and tenure (`home_place_40`)

Verdict: **Partially functional**. The buyout flips tenure, retires the lease and posts cash/ledger once, and `computeNav` values owned land while pricing leased rent as a liability; but the buyout price is derived from another parcel's minimum catalog price (HP40-03) and the parcel mortgage balance is never reconciled with its term-loan twin (HP40-04). Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Paths exercised for this parcel

- Starting lease: `buy_land { parcelId: 'home_place_40' }` is the only acquisition path, because `purchase_price_cents_per_acre` is `null`. `isBuyout` is true only while `held.tenure === 'leased' && parcel.starting_lease === true`.
- Sale: after the buyout, `sell_land { parcelId: 'home_place_40' }` is the only exit; it is refused while a growing annual stand occupies `F-001`.

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_land` (`leases`, order 29, `M/A/E`), schema requires `parcelId`/`parcel_id`, optional `financed`, `amountCents`, `dry_run` | always available; `dry_run` wrapped because `leases` is in `DRY_RUN_DOMAINS` | inline handler | posts ledger, updates `land.parcels`, retires lease, may add term loan | none | `LandParcelState.tenure` flips `leased`→`owned`, `annualRentCents: null`, `marketValueCents` set, `mortgageBalanceCents` set when financed | result reports `buyout`, `retiredLeaseIds`, `downPaymentCents`, `mortgageCents`, `quoteSource` | debit `land` total; credit `cash` down payment; credit `term_loan` mortgage | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`buy_land`, 29) | source-verified |
| Exposed | `sell_land` (order 29.2, `M/A/E`) | always available | inline handler | posts ledger, removes parcel and every field with that `parcelId`, pays off mortgage loans | none | parcel disappears; lien guard runs first | reports `salePriceCents`, `costBasisCents`, `capitalGainCents`, `closingCostsCents`, `netCashCents`, `mortgagePayoffCents`, `ignoredArgs` | cash = `netCash − mortgagePayoff`; `professional_fees` closing; `term_loan` payoff; `land` credit `min(basis, quote)`; `other_income` gain | `leases.ts#leasesToolEntries` (`sell_land`, 29.2) | source-verified |
| Reachable | both tools need no hidden state | cash 10,000,000¢ covers the 7,344,000¢ buyout on day 1, or `financed: true` with the 80% LTV floor | `parcelMinimumDownPaymentCents` overrides a lower caller down payment and reports `downPaymentOverridden` | — | — | no invariant blocks it | `ALREADY_HELD` on a repeat buy; `UNKNOWN_PARCEL` on a repeat sale | `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT` (80) | source-verified |
| Effective | pricing | `parcelClosingCostsCents` = 2% (`PARCEL_CLOSING_COST_PCT`); sale net deducts the same 2% | `parcelSaleQuoteCents` reads `marketValueCents`; `parcelCostBasisCents` prefers the catalog per-acre price, else `marketValueCents`; `parcelCapitalGainCents` floors at 0 | `revaluedLandQuoteCents` bounded at 3%/yr up to 10 years | basis recorded via `recordPurchaseBasis(landBasisKey(parcel.id))` | no caller price accepted (ignored args echoed) | owned parcels enter `landMarketValueCents`; leased parcels enter `contractedLeaseRentCents` | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCostBasisCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`, `#parcelSaleNetCashCents`, `#revaluedLandQuoteCents` | source-verified |
| Settled | NAV | `computeNav`→`collectRawSums` | `landMarketValueCents` skips `tenure !== 'owned'`; `outstandingObligationsCents` adds `parcels[].mortgageBalanceCents`; `termLoanDebt` excludes `land-mortgage-*` ids | `lender.ts#landMortgageLoanId` | invariant `assertLand` requires owned market value and forbids a leased mortgage | `get_nav_breakdown` / `assetSales` expose owned quotes | mortgage counted once through obligations, not again through `termLoanDebt` | `src/farmbench/engine/scoring.ts#computeNav`, `#landMarketValueCents`, `#outstandingObligationsCents`, `#contractedLeaseRentCents` | source-verified |

## Source-derived arithmetic

- Buyout price per acre = `min` of every non-null catalog purchase price = 180,000¢ (CRP-ready strip 35, a C-class 35-acre parcel) → 7,200,000¢ + 2% closing = 7,344,000¢. This is unrelated to the 40-acre B-class home place.
- If financed at the 80% floor: down 1,468,800¢, mortgage 5,875,200¢.
- A same-year buy then sale loses two 2% closing charges: 7,344,000 → 7,197,120 net cash.

## Findings

- **HP40-03 (High, source-verified)** Starting-lease buyout priced from another parcel's minimum published price.
- **HP40-04 (High, source-verified)** `LandParcelState.mortgageBalanceCents` is written once at purchase (`leases.ts`, `buy_land`) and never updated when the mortgage term loan is repaid (`src/farmbench/engine/finance.ts#repayTermLoan`) or partially paid; NAV keeps subtracting the stale balance through `outstandingObligationsCents` forever.

Tenure semantics themselves pass: owned parcels earn market value in `computeNav`, leased parcels contribute only the remaining contracted rent as a liability, and a repeat buy/sale is refused.
