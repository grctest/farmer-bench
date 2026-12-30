# Stage 2 — Acquisition and tenure

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `buy_land` order 29, `domain: leases`, `phase: 'M/A/E'`, closed schema with required `parcelId`/`parcel_id` |
| Reachable | pass | `hill_quarter_160` is absent from `state.land.parcels` at opening, has a catalog purchase price, and the `buy_land` schema accepts the needed args |
| Executed | source-verified only | handler posts ledger and writes `land.parcels` + `fields`; not run |
| Effective | pass (with caveat) | tenure flips to `owned`; `computeNav` charges owned market value; leased parcels contribute nothing to land value and only contracted rent to obligations |
| Observable & recoverable | pass | refusal codes `UNKNOWN_PARCEL`, `ALREADY_HELD`, `NOT_FOR_SALE`, `INSUFFICIENT_FUNDS`; finance down-payment override is echoed in `ignoredArgs` |
| Settled & durable | **finding F1** | purchase posts once; mortgage repayment does not reduce NAV debt; see below |
| Repeatable & economical | not established | closing costs capitalised into market value; carry costs are source-derived in stage 12 |

## Evidence matrix

| Step | Public tool/action | Schema / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Buy out-of-tenure parcel | `buy_land` | `parcelId`/`parcel_id`, `financed`, `amountCents`, `dry_run`; phase M/A/E; no price key | `leases.ts#buy_land` | `parcelClosingCostsCents` (2%), `parcelMinimumDownPaymentCents` (80% LTV), `revaluedLandQuoteCents`, `createSoil('clay_loam')`; writes `land.parcels` (`tenure: owned`, `marketValueCents`) and appends a `FieldState` | — | `LandParcelState` with `marketValueCents`; `owned` must have market value (`state/invariants.ts:1839`) | result returns `fieldId`, `totalCents`, `quoteSource`, `downPaymentOverridden` | ledger: `land` debit total, `cash` credit down payment, `term_loan` credit mortgage | `tools/registry/leases.ts:931-1203` | source-verified |
| Closing costs | — | — | `parcelClosingCostsCents` | `Math.round(price * 2 / 100)` | — | — | quoted in result | included in `land` debit | `engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT`, `#parcelClosingCostsCents` | source-verified |
| Basis / gain helpers | — | — | `parcelCostBasisCents`, `parcelSaleQuoteCents`, `parcelCapitalGainCents`, `parcelSaleNetCashCents` | — | — | — | returned in sale readout | sale ledger | `engine/parcel-transfers.ts` | source-verified |
| Tenure in NAV | — | — | `scoring.ts#landMarketValueCents` | — | — | — | — | sums only `tenure === 'owned'` `marketValueCents`; leased parcels contribute no land bucket | `engine/scoring.ts:1623-1633` | source-verified |
| Leased rent obligation | — | — | `contractedLeaseRentCents` | — | — | reads non-terminated non-flex/crop-share agreements | — | charged in `outstandingObligationsCents` | `engine/scoring.ts:1641-1664` | source-verified |
| Mortgage liability in NAV | — | — | `outstandingObligationsCents` | — | — | reads `parcel.mortgageBalanceCents` | — | `termLoanDebt` excludes `isLandMortgageLoanId` loans to avoid double counting | `engine/scoring.ts:931-943, 1678-1680` | source-verified |
| Repay land mortgage | `repay_term_loan` | `loanId`/`loan_id`, `amountCents`/`amount`; phase M/A/E | `finance.ts` | reduces `finance.termLoans[].balanceCents`; **does not update `parcel.mortgageBalanceCents`** | — | parcel record keeps original mortgage balance | — | cash decreases, NAV obligations unchanged → NAV drops by the repayment | `tools/registry/finance.ts:697+`, `scoring.ts:936`, `leases.ts:1109` | source-verified |

## Findings

- **F1 (High)** — The NAV land obligation is sourced from the static `parcel.mortgageBalanceCents` populated only by `buy_land`, while the live land-mortgage `TermLoanState` is deliberately excluded from `termLoanDebt` (`scoring.ts:936`). Nothing updates `parcel.mortgageBalanceCents` on `repay_term_loan` or `refinance_loan`. A principal repayment therefore lowers cash without lowering the liability, so NAV falls by the repayment amount. Fix and regression in `findings-and-fixes.md`.
- The purchase itself is NAV-neutral: the `land` account is debited `totalCents` (price + closing) and the parcel's `marketValueCents` is set to `revaluedLandQuoteCents(totalCents)` (equal at year 0), so the 2% closing cost is capitalised rather than expensed. This is internally consistent but makes the buy closing cost a recoverable carrying amount rather than a loss.
- A financed purchase with `amountCents` below the 80% LTV floor is silently raised to the minimum and the override is reported in `ignoredArgs`; a caller cannot finance more than 80% of the total price.
- `sell_land` is the only exit; it pays off `landMortgageLoans(state, parcelId)`, retires the parcel, and cannot be called twice (`UNKNOWN_PARCEL` on the second call).

## Stage verdict

**Partially functional** — acquisition and tenure are live and state-derived, but NAV does not follow a mortgage principal repayment (F1). No dispatcher execution was performed.

