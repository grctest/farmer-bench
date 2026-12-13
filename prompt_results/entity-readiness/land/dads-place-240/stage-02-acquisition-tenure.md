# Stage 2 - Acquisition and tenure

**Stage question:** Do `buy_land`/`sell_land` post cash, NAV and the mortgage once, flip tenure to owned, and price the 240-acre B+ parcel from state rather than a caller label?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial (economically out of reach in season - DP-01) | source-verified arithmetic |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (mortgage obligation staleness - DP-03) | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `buy_land` is registered once, order 29, phase `M/A/E`, aliases `parcelId`/`parcel_id` | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (785-818) | source-verified | confirmed |
| Price is `790,000 × 240 = 189,600,000¢`; closing 2% = 3,792,000¢; total 193,392,000¢ | `#buy_land` (842-867); `src/farmbench/engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT` (13), `#parcelClosingCostsCents` (85-90) | source-verified | confirmed |
| Financed buys enforce a 20% LTV floor: minimum down 38,678,400¢; a lower caller amount is raised and echoed in `ignoredArgs` | `#buy_land` (868-898, 1044-1049); `#parcelMinimumDownPaymentCents` (63-82); `#PARCEL_MAX_LTV_PCT` (17) | source-verified | confirmed |
| Opening liquidity is 15,000,000¢ (10,000,000 cash + 5,000,000 operating line) | `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (83), `#OPERATING_LINE_CENTS` (84); `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`borrow_operating_line`, 358-423) | source-verified | **DP-01** |
| The purchase posts one ledger entry (land debit; cash and term_loan credits) | `#buy_land` (911-936) | source-verified | confirmed |
| Tenure flips to owned with `marketValueCents` and `mortgageBalanceCents`; a lease buyout retires the lease, dads is not the starting lease | `#buy_land` (831-834, 953-1029) | source-verified | confirmed |
| Owned parcel earns market value in NAV; leased adds contracted rent to obligations | `src/farmbench/engine/scoring.ts#landMarketValueCents` (1524-1534), `#contractedLeaseRentCents` (1541-1565), `#outstandingObligationsCents` (1575-1606) | source-verified | confirmed |
| Market value revalues at a bounded 3%/yr for at most 10 years | `src/farmbench/engine/parcel-transfers.ts#revaluedLandQuoteCents` (36-61), `#LAND_MARK_APPRECIATION_PCT` (15), `#LAND_MARK_MAX_YEARS` (16) | source-verified | confirmed |
| `sell_land` requires owned tenure and no live annual stand | `#sell_land` (1068-1135) | source-verified | confirmed |
| Caller `salePriceCents`/`costBasisCents` are ignored | `#sell_land` (1099-1107, 1316-1321) | source-verified | confirmed |
| Sale posts net cash, closing costs, mortgage payoff and the gain once; removes parcel and fields | `#sell_land` (1184-1324) | source-verified | confirmed |
| Capital-gain basis prefers catalog list price over recorded basis | `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents` (113-136); `#sell_land` (1146-1172) | source-verified | **DP-06** |
| Mortgage liability on the parcel is not updated by nightly interest capitalization | `src/farmbench/engine/finance.ts#accrueTermLoanInterest` (512-568); `src/farmbench/engine/scoring.ts#computeNav` (861-865, 1582-1585); only writer `#buy_land` (964) | source-verified | **DP-03** |

## Trace

`buy_land{parcelId:'dads_place_240', financed:true, amountCents:X}` → catalog row → not held → price 240 × 790,000 = 189,600,000 → closing 3,792,000 → total 193,392,000 → `minimumDownPaymentCents = 193,392,000 − round(193,392,000 × 0.8) = 38,678,400` → cash check → ledger `land` debit 193,392,000, `cash` credit X, `term_loan` credit 193,392,000 − X → `finance.termLoans` gets `land-mortgage-dads_place_240` → parcel `tenure:'owned'`, `marketValueCents = revaluedLandQuoteCents(total, yearIndex)`, `mortgageBalanceCents = mortgage` → new field F-00x from `createSoil('loam')`.

At Night, `accrueTermLoanInterest` adds interest to the term loan only; `computeNav` reads `parcel.mortgageBalanceCents` (unchanged principal) as the obligation and excludes the land-mortgage term loan from `termLoanDebt`, so NAV does not see the interest (DP-03).

`sell_land` reverses: `lienSaleGuard` first, then the engine quote (book market value revalued), net cash, mortgage payoff from `landMortgageLoans`, capital gain from `parcelCostBasisCents` (catalog price + closing, DP-06), parcel/field removal, and CRP key/cover cleanup.

## Gaps

- **DP-01:** the 38,678,400¢ minimum down payment is 2.58x the 15,000,000¢ opening liquidity; only multi-year accumulation or heavy liquidation reaches it.
- **DP-03:** the mortgage liability is a snapshot; capitalized interest (6.25% of the mortgage per year) never reaches NAV.
- **DP-06:** basis from the catalog, not from cash paid.
