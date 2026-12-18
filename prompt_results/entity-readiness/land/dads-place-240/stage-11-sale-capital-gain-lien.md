# Stage 11 — Sale, capital gain and lien (`dads_place_240`)

**Claim audited**: `sell_land` honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`; `parcelSaleNetCashCents`, `parcelCapitalGainCents`, `forcedLiquidationBreakdown`, `computeDetailedNav` settle once, release the lien, remove the parcel from NAV and prevent double sale.

**Stage verdict**: **Fully functional**.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Lien guard | `leases.ts#sell_land` calls `lender.ts#lienSaleGuard`; refusal `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien`/`release_lien` | source-verified | Pass |
| Caller pricing ignored | `salePriceCents`/`costBasisCents` collected into `ignoredArgs`; `callerPricing.status = ignored` | source-verified | Pass |
| Gain bounded | `parcelCapitalGainCents = max(0, sale − basis)`; `revaluedLandQuoteCents` bounded 3%/yr, 10-yr cap | source-verified | Pass |
| Net cash / mortgage | `parcelSaleNetCashCents` = quote − 2% closing; `landMortgageLoans` payoff debits `term_loan`, removes term loan and `mortgageBalanceCents` | source-verified | Pass |
| Parcel removed from NAV | handler filters `state.land.parcels` and `state.fields` by `parcelId`; `scoring.ts#landMarketValueCents` then sees no owned parcel | source-verified | Pass |
| Double sale prevented | second call finds no parcel → `UNKNOWN_PARCEL` | source-verified | Pass |
| Balanced ledger | verified arithmetic: debits = cashProceeds + closing + payoff = salePrice; credits = bookBasis + gain = salePrice | source-verified | Pass |
| Forced-liquidation NAV | `scoring.ts#forcedLiquidationBreakdown`, `#forcedLiquidationNav`, `#computeDetailedNav`; land haircut 0.9 | source-verified | Pass |

## Full trace

- **Public tool / schema**: `sell_land` (leases, M/A/E, order 29.2); closed schema via generated fallback; price-like keys ignored and echoed.
- **Registration / availability**: one entry, provider-visible; M/A/E phases.
- **Handler → engine**: `postLedgerEntry` with cash/professional_fees/term_loan/land/other_income lines; `recordPurchaseBasis` basis used for gain; stale CRP election/duty and conservation restriction cleared; clearing stands block the sale with `terminate_crop`/`harvest_field` alternatives.
- **Scheduler / Night**: no separate Night system; settlement synchronous. `finance/lending-night.ts` no longer accrues interest on a removed land-mortgage term loan.
- **Persisted state / invariants**: parcel and field removed; `assertLand` sees no owned-parcel-without-value; `assertStateInvariants` money sweep checks balanced ledger.
- **Observation / alerts**: `get_nav_breakdown`/`forced` basis reflects the removal; sale result reports `capitalGainCents`, `netCashCents`, `cashProceedsCents`, `termLoanIds`, `revaluationApplied`.
- **Ledger / NAV**: one posting; gain in `other_income`; land asset removed once; no double count (mortgage not counted both as parcel balance and term-loan principal).
- **Evidence class**: source-verified.

## Notes

- ` liens` are advisory in scoring (LC-16): pledged assets carry the same value in both bases; the sale gate is enforced at the tool layer via `lienSaleGuard`, not in NAV. This matches `lat.md/scoring.md`.
- No double-sale or mint path found.
