# Stage 3 — Pricing and settlement math (term loan)

Verdict: **Fully functional with one finding (TL-E, Low)**. Claims are **source-verified**; runtime not re-probed.

Principal, rate and repayment are computed from persisted state with integer cents and published constants; no caller price enters settlement.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Principal from persisted state | `request_credit` caps `amountCents` (`finance-credit.ts:196-207`, `:275-276`) and stores it in the scheduled item (`:541`); `settleDueCreditDisbursements` reads `item.amountCents` (`finance.ts:974`) and `issueTermLoan` posts exactly that principal (`finance.ts:482-490`). | Pass |
| Rate from persisted state | `creditRateBps(product, rating, primePct)` (`credit.ts:893`) with `primePct = DEFAULT_PRIME_PCT` (`finance-credit.ts:231`); stored under `creditDisbursementRateKey` (`:530`) and read back at disbursement (`finance.ts:981-987`); guarantee effective rate from `guaranteePricingCents` (`:420-428`). | Pass |
| Standing re-pricing | `issueTermLoan` multiplies `annualInterestBps` by `lenderStandingTermFactor(state)` (`finance.ts:458-467`); `credit.ts:902` derives the factor from persisted lender reputation. | Pass |
| Repayment math | `accrueTermLoanInterest` rounds `balanceCents * annualInterestBps / (10000*365)` (`finance.ts:528-530`); `repayTermLoan` splits accrued vs principal with integer cents (`:880-885`); `serviceDueTermLoans` pays the full persisted balance (`:713-724`). | Pass |
| Bounded inputs | `issueTermLoan` validates safe-integer balance/rate/date (`finance.ts:439-452`); `creditDecision` validates finite non-negative amount and closed product set (`credit.ts:391-398`); `creditAbsoluteDay` bounds year/day (`credit.ts:940`). | Pass |
| Published constants | `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:909`), `RATING_SPREAD_PCT` (`credit.ts:81`), `CALIBRATED_LENDERS` FSA rates (`credit.ts:368-373`), `CREDIT_PRODUCT_TERM_DAYS` (`credit.ts:817`). | Pass |
| Quote parity with posting | `get_credit_status.rateBps` and `request_credit.rateBps` return the raw computed rate without `lenderStandingTermFactor`, while `issueTermLoan` re-prices at disbursement. The status tool separately exposes `lenderStandingFactor`, so the input is disclosed but the headline quote does not match the posted rate. | **Fail — TL-E (Low)** |
| No caller-forged economics | `CREDIT_RATE_TENOR_ARG_KEYS` echoed in `ignoredArgs` (`finance-credit.ts:233-237`); `get_credit_status` echoes them unless `whatIf` (`finance.ts:1376`). Residual `premiumRate` issue is TL-A. | Pass (TL-A tracked at Stage 1) |

## Complete trace

- **Public tool / action / schema**: `request_credit` (`borrow_credit`), `get_credit_status` (`get_credit`), `repay_term_loan`, `refinance_loan`, all finance domain.
- **Registration and availability predicate**: see Stage 1/2; no hidden prerequisite.
- **Handler**: `request_credit.invoke` (`finance-credit.ts:180`) → `creditDecision` (`credit.ts:385`) → rate/term persistence (`:411-534`).
- **Engine mutation**: `settleDueCreditDisbursements` (`finance.ts:960`) → `issueTermLoan` (`finance.ts:435`) → `applyEffects`/`postLedgerEntry` (`ledger.ts:150`).
- **Scheduler/Night caller**: `interestAccrualNight` (`lending-night.ts:63`, `:90`) via `createFinanceSystem` (`finance-system.ts:182`).
- **Persisted state and invariants**: `finance.termLoans`, `programsState.funds` rate key, ledger `term_loan` balance; `assertFinance` (`invariants.ts:1262-1270`) enforces ledger/loan equality; `assertLedgerBalanced` (`ledger.ts:438`).
- **Observation/alert**: `get_credit_status.termLoans[].annualInterestBps` (`finance.ts:1465`), `lenderStandingFactor` (`:1474`); `CREDIT_DISBURSED` notice (`finance.ts:1032`).
- **Ledger/NAV settlement**: `cash`/`term_loan` at issuance (`finance.ts:481-490`); `interest`/`term_loan` at accrual (`finance.ts:542-553`); `term_loan`/`cash` at service/repay (`finance.ts:714-724`, `:930-937`); NAV liability `termLoanDebt` (`scoring.ts:829`).
- **Evidence class**: **source-verified**; no runtime probe.

## Finding at this stage

**TL-E (Low)** — `finance.ts:1462-1474` exposes `rateBps: creditRateBps(authoritativeProduct, authoritativeRating, DEFAULT_PRIME_PCT)` and `request_credit`'s `data.rateBps` (`finance-credit.ts:551`) without the standing factor, while `issueTermLoan` (`finance.ts:458-467`) multiplies the stored rate by `lenderStandingTermFactor`. When lender standing is not neutral (score 50), the agent's quoted rate differs from the rate actually posted on the loan. The factor is separately disclosed, so this is a Low transparency drift rather than hidden state.
