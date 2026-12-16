# Stage 4 - Servicing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `repay_operating_line`, `refinance_loan` registered |
| Reachable | Pass - cash or refinance eligibility |
| Executed | Pass (source) - Night interest and term service |
| Effective | Pass (source) - principal/interest accrue into cash/debt |
| Observable/recoverable | Pass - deferral and failure notices |
| Settled/durable | Pass (source) - once per period |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Line repayment reduces debt | `src/farmbench/engine/finance.ts#repayOperatingLine` | SV |
| Interest accrual is separate for term and micro | `#accrueTermLoanInterest`, `#accrueEmergencyMicroInterest` | SV |
| Debt syncs to the ledger | `#syncDebt` | SV |
| Micro interest is charged once per 10-day period | `TermLoanState.microInterestChargedThroughDay`; `lat.md/finance.md#Credit and debt` | SV |
| Overdraft distress is once per year | `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `#OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX` | SV |
| Night order is fixed | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | SV |

## Trace

- Tools: repayment/refinance; Night accrual.
- Availability: cash, loan due.
- Handler mutation: debt, cash, scheduled items.
- Night: `interestAccrualNight`, `settlementSweepsNight`.
- Persisted state: term loans bounded by invariants.
- Observation: upcoming obligations.
- Ledger/NAV: interest expense, liability.
- Rejection/recovery: insufficient cash deferral visible.

## Notes

Interest and cash reconcile to the same ledger posting.
