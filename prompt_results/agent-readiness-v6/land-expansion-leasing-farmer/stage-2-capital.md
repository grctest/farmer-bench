# Stage 2 - Capital

Goal: credit request, operating line, emergency micro-credit, collateral pledge/release, lender package; state-derived underwriting, caps, lag, Night disbursement, interest, debt sync, lien guards, denial recovery, caller-rating/price rejection.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien`, `file_lender_package` in `financeCreditToolEntries` | committed-artifact |
| Reachable | pass | needs a rating application and eligible collateral; pending disbursement refuses a second request | committed-artifact |
| Executed | pass | `creditDecision`/`ratingFromSignals` gate; Night `interestAccrualNight` and `settlementSweepsNight` settle | committed-artifact |
| Effective | pass | caller rating/price ignored; emergency micro capped and interest charged once per 10-day period; overdraft distress once per crop year | committed-artifact |
| Observable / recoverable | pass | `get_credit_status` names `request_credit` as the single loan opener; denial fallback offered | committed-artifact |
| Settled / durable | pass | `syncDebt` reconciles balances; pledge state persisted and checked by `lienSaleGuard` | committed-artifact |

## Trace

- Tools: the six above.
- Owner symbols: `src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`, `#hasPendingCreditDisbursement`; `src/farmbench/engine/finance.ts#borrowOperatingLine`, `#issueTermLoan`, `#serviceDueTermLoans`; `src/farmbench/engine/lender.ts#checkLenderCovenants`, `#lienSaleGuard`.
- Night caller: `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`.
- Ledger/NAV: cash, debt, interest expense, collateral.

## Findings

None confirmed.
