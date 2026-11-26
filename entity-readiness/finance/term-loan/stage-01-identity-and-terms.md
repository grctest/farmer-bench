# Stage 1 — Identity and terms (term loan)

Verdict: **partial** — terms are engine-/state-derived and exposed once, but the public entry is `request_credit`, not `issue_term_loan`. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `issueTermLoan` validates id, balance, rate, due dates, uniqueness | source-verified | `engine/finance.ts:368-419` | pass |
| `refinance_loan` single registration | source-verified | `tools/registry/finance.ts:354` | pass |
| `get_lender_status` discloses termLoans with due dates | source-verified | `finance.ts:1071-1079` | pass |
| Caller `rating`/`primePct`/filing flags ignored | source-verified | `finance-credit.ts:160-175` | pass |
| Public tool `issue_term_loan` | source-verified | 0 hits in `src` | **fail (F-06)** |
| Rate/prime/collateral in status | source-verified | `finance.ts:1037-1080` | **fail (F-03)** |

## Full trace

- **Public tool/action + schema:** `request_credit` (`product:'equipment_term'|'storage_facility'|...`) → scheduled disbursement → Night `issueTermLoan`; `refinance_loan` / `refinance`; `get_lender_status` / `get_lender`. Generated schemas omit `loanId`, `rating`, `primePct`, filing flags (F-01).
- **Registration/availability:** `financeCreditToolEntries` (`finance-credit.ts:117`), `financeToolEntries` (`finance.ts:161`), each spread once; no availability predicate.
- **Handler:** `finance-credit.ts#request_credit:127-460`, `finance.ts#refinance_loan:360-447`, `#get_lender_status:938-1081`.
- **Engine mutation:** `issueTermLoan` posts `{cash debit, term_loan credit}`; `refinance_loan` capitalizes 1% fee and +100bps into a replacement loan and posts interest/term_loan.
- **Scheduler/Night:** `settleDueCreditDisbursements` (`engine/finance.ts:621`) issues at night after the published lag.
- **Persisted state/invariants:** `finance.termLoans`, `defaultedLoanId`; invariant hub validates loan fields and dangling default.
- **Observation/alert:** `get_lender_status` lists `termLoans` and `defaultedLoanId`.
- **Ledger/NAV:** `scoring.ts:586-590` counts term-loan debt; `terminalSettlementPayout` on liquidation basis.
- **Fix refs:** F-03, F-06, F-01, F-10.
