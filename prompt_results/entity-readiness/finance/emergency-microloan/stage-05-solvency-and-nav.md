# Stage 5 — Solvency and NAV — emergency microloan

Verdict: **Functional**. Cash, debt and interest reconcile through the ledger and `computeNav`; cross-season ids differ because the prefix carries year and day. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Cash/debt posted once at draw | source-verified | `issueTermLoan` balanced post | present |
| Interest posted once per period | source-verified | `accrueEmergencyMicroInterest` | present |
| Debt and receivables in NAV | source-verified | `scoring.ts#computeNav` | present |
| Cross-season id uniqueness | source-verified | id includes `yearIndex`/`day` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `request_emergency_micro`, `get_lender_status` |
| Exact schema | read-only status aliases |
| Registration / availability | finance domain |
| Handler | reports loan balance, due date, 0 bps (EM-03) |
| Engine mutation | draw/accrual/repayment postings |
| Scheduler/Night caller | lending-night accrual + servicing |
| Persisted state / invariants | ledger, `termLoans[]` |
| Observation / alert | `termLoans` readout, loan_due deadline |
| Ledger / NAV settlement | one posting per event; debt counted once |
| Exact source symbols | `computeNav`, `postLedgerEntry`, `get_lender_status` |
| Evidence class | source-verified |

## Findings raised here
EM-03 recurs (readout does not disclose the periodic charge). No NAV double-count found.
