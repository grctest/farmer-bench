# Stage 2 — Acquisition and tenure (`dads_place_240`)

**Claim audited**: `buy_land`/`sell_land` economics are state-derived and settle once; closing at `PARCEL_CLOSING_COST_PCT = 2`; minimum LTV down payment; tenure flips to owned; owned parcels earn market value in `computeNav`, leased parcels contribute contracted rent.

**Stage verdict**: **Partially functional** — the full settlement path is live and state-derived, but acquisition is not fundable from the standard opening (F-01) and a leased non-starting parcel has no lease-to-own conversion (F-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Buy tool registered once, provider-visible | `tools/registry/leases.ts` order 29, `name: 'buy_land'`, domain leases, phase M/A/E, closed `inputSchema{parcelId?,parcel_id?,financed?,amountCents?,dry_run?}` with `anyOf` requiring one parcel-id alias | source-verified | Pass |
| Sell tool registered once | `tools/registry/leases.ts` order 29.2, `name: 'sell_land'`, domain leases, phase M/A/E | source-verified | Pass |
| Closing costs at 2% | `parcel-transfers.ts#PARCEL_CLOSING_COST_PCT = 2`, `#parcelClosingCostsCents` | source-verified | Pass |
| Cost basis/quote/gain/net cash | `parcel-transfers.ts#parcelCostBasisCents`, `#parcelSaleQuoteCents`, `#parcelCapitalGainCents` (floored at 0), `#parcelSaleNetCashCents`; `revaluedLandQuoteCents` bounded 3%/yr, 10-yr cap | source-verified | Pass |
| LTV floor enforced | `parcel-transfers.ts#PARCEL_MAX_LTV_PCT = 80`, `#parcelMinimumDownPaymentCents`; buy handler clamps `amountCents` up and echoes `ignoredArgs: ['amountCents']` when overridden | source-verified | Pass |
| Tenure flips / lease retired | buy handler sets `tenure: 'owned'`, `annualRentCents: null`, appends/replaces parcel, creates a field; buyout path (only `starting_lease === true`) terminates lease agreements and drops their scheduled items | source-verified | Pass |
| Mortgage posted once | buy handler posts `land` debit / `cash` credit / `term_loan` credit for the mortgage; adds `landMortgageLoanId(parcel.id)` term loan and `parcel.mortgageBalanceCents`; sell handler removes both and credits the payoff | source-verified | Pass |
| Owned ⇒ market value; leased ⇒ rent liability | `scoring.ts#landMarketValueCents` (only `tenure === 'owned'`, throws if no market value) and `#contractedLeaseRentCents` (liability in `outstandingObligationsCents`) | source-verified | Pass |
| No double-count of land mortgage | `scoring.ts#collectRawSums` excludes land-mortgage ids from `termLoanDebt`; `outstandingObligationsCents` counts `parcel.mortgageBalanceCents` once | source-verified | Pass |

## Full trace

- **Public tool / schema**: `buy_land` (above). `sell_land` ignores `salePriceCents`/`costBasisCents` (echoed in `ignoredArgs`), refuses a growing annual crop (`CROP_STAND_BLOCKS_SALE` with `terminate_crop`/`harvest_field` alternatives) and a live lien (`SALE_REQUIRES_LIEN_RELEASE`).
- **Availability predicate**: `hasLeaseBindingAuthority` gates `create_lease`; `buy_land` itself is owner-phase M/A/E. Both reach `invokeTool` through `TOOL_REGISTRY` and the closed schema validator.
- **Handler → engine mutation**: `postLedgerEntry` for cash/land/term_loan/other_income; `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)`; `createSoil(soilTextureForClass(parcel.soil_class))` for the new field. `sell_land` removes parcel + field, clears stale CRP election/duty and posts a balanced entry (verified: debits = sale price, credits = book basis + gain).
- **Scheduler / Night**: land-mortgage interest accrues through `finance/lending-night.ts#interestAccrualNight` via `finance.termLoans`; `financial-lifecycle.ts` handles maturity. No separate land buy/sell Night system is needed — settlement is synchronous at the handler.
- **Persisted state / invariants**: `assertLand` requires owned parcels to have `marketValueCents`; `assertStateInvariants` sweeps `land.*.marketValueCents`/`mortgageBalanceCents` as non-negative safe integers.
- **Observation / settlement**: `get_nav_breakdown` publishes `nav.land`; `get_lease_status` publishes rent.
- **Evidence class**: source-verified.

## Arithmetic (source-derived, not runtime)

- Price = 790,000 × 240 = **189,600,000¢**. Closing (2%) = **3,792,000¢**. Total = **193,392,000¢**.
- Financed minimum down payment = total − 80% × total = **38,678,400¢**. Opening cash = **10,000,000¢** (`scenario.ts#STARTING_CASH_CENTS`), operating line = **5,000,000¢** (`#OPERATING_LINE_CENTS`) — short **28,678,400¢** before any other spend. The handler refuses with `INSUFFICIENT_FUNDS` and `enablingTool: borrow_operating_line`.
- A gated `request_credit` → `government_guaranteed` disbursement (max 255,800,000¢, 21-day lag, requires a commercial denial on record) exists and could theoretically bridge the gap; approval was **not** probed and underwriting gates (working-capital ≥0.1, debt-to-asset ≤0.7, DSCR ≥1.15) may refuse. Economic viability is therefore **not verifiable**, not proven impossible.

## Findings

- **F-01 (High)** — acquisition/improvement economically unreachable from the standard opening.
- **F-03 (Low)** — acquisition-created fields omit `parcelFeatures` (immaterial here: `features: []`).
- **F-04 (Low)** — no lease-to-own conversion for `dads_place_240`: `buy_land` returns `ALREADY_HELD` while the parcel is leased because `starting_lease` is false. The agent must terminate the lease first.
