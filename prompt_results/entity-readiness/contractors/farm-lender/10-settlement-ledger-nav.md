# 10 — Settlement, ledger and NAV

Verdict: **Fully functional**. Credit fees, down payments, interest, waiver charges and guarantee costs post once through `postLedgerEntry`; cash and NAV reflect them immediately; scoring subtracts operating debt and term loans; state survives ticks and the year boundary without double posting.

## Evidence matrix

| Flow | Posting | Timing | Evidence |
|---|---|---|---|
| Guarantee fee | `professional_fees` debit / `cash` credit, `guarantee_fee_paid:<scheduledId>` marker | in `request_credit` before scheduling; `INSUFFICIENT_FUNDS` if short | source-verified |
| Down payment | asset (`structures`/`equipment`) debit / `cash` credit, `credit_down_payment:<scheduledId>` key | in `request_credit`; checked against cash | source-verified |
| Credit disbursement | `issueTermLoan` debits `cash`, credits `term_loan`; adds a `TermLoanState` with stored rate; term maturity = day + product term | Night `interestAccrualNight` → `settleDueCreditDisbursements` on the due day | source-verified |
| Operating line draw | `borrowOperatingLine` ledger posting; `finance.debtCents` updated | tool call (or Night cash sweep) | source-verified |
| Operating line interest | `accrueInterest` with `operatingLineRateBps` | every Night | source-verified |
| Covenant waiver fee | `professional_fees` debit / `cash` credit; marker protects repeat charging | day 306+ nights | source-verified |
| Returned payment | `fines` debit / `cash` credit = 3,500¢ | tool call | source-verified |
| Supplier reinstatement | `professional_fees` debit / `cash` credit = 3,500¢ | `clear_supplier_hold reinstate:true` | source-verified |
| Operating-line payoff | `operating_loan` debit / `cash` credit = ledger balance; `syncDebt` | `pay_off_lien` | source-verified |
| Term loan repayment | `term_loan` debit / `cash` credit; loan removed | `repay_term_loan`, `serviceDueTermLoans`, `pay_off_lien` | source-verified |
| Waiver/step-up resets | `withoutCovenantMarker` on a clean year; `lender_spread_step_up_pts` zeroed | clean Night check | source-verified |

## Trace: NAV and scoring

- `computeNav` (`src/farmbench/engine/scoring.ts:1141`) builds raw sums where:
  - `debt = state.finance.debtCents + termLoanDebt` (term loans excluding land mortgages, so a parcel mortgage isn't double-counted via `outstandingObligationsCents`),
  - `obligations = outstandingObligationsCents + complianceLiabilityNavCents`,
  - `navLiabilityTotalCents` (`:1522`) subtracts these from assets.
- `scoreFarmRun` (`:1408`) calls `computeNav` and `forcedLiquidationBreakdown` on the terminal state; bankruptcy forces the forced basis.
- Because fee/interest/down-payment postings all hit the ledger and `finance.cashCents` is refreshed from `accountBalanceCents(ledger,'cash')` (or `applyEffects`), cash and NAV agree at the same tick. `assertStateInvariants` enforces ledger cash == `finance.cashCents` and term loans == `termLoans`.
- Year boundary: `covenantsNight` resets `capex_cents` and clears `lender_consent:new_debt` on day 1; year-keyed limit/spread/filed-day keys do not leak into the next year; `lender_spread_step_up_pts` is global and reset when cured.

## Persistence/durability

- `state.programsState` (applications + funds), `state.scheduled` (credit disbursements), `state.finance` (cash/debt/termLoans) and `state.ledger` are all serialised in the normal FarmState snapshot. `lenderLineLimitCents`/`lenderLineSpreadPts` are pure readers with safe defaults (null/0) so an older snapshot without them does not crash.
- `settleDueCreditDisbursements` deletes the scheduled item and `credit_<id>_*` funds keys and adds a `CREDIT_DISBURSED` notice, so a replay cannot re-issue the loan (the term loan id also exists and `issueTermLoan` rejects duplicate ids).

## Notes

- `postLedgerEntry` rejects unbalanced entries by design; every listed posting is balanced.
- The waiver fee posts without a dedupe key, relying on breach/waiver markers. With the `no_new_debt` marker bug the fee still posts once (the marker logic prevents re-charge), but the associated step-up is reset early.
- `settleDueCreditDisbursements` derives the loan id as `CREDIT-<product>-<scheduledId>` — deterministic and unique.
