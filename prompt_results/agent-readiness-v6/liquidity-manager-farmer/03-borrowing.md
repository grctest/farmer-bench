# Stage 3 - Borrowing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `borrow_operating_line`, `request_credit`, `request_emergency_micro` registered |
| Reachable | Pass - M/A/E, rating, documents, cap |
| Executed | Pass (source) - decision, scheduled disbursement, ledger |
| Effective | Pass (source) - rate/limit/cap state-derived |
| Observable/recoverable | Pass - denial reason, missing document, next tool |
| Settled/durable | Pass (source) - one disbursement per product |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Operating-line draws are ledger-backed | `src/farmbench/engine/finance.ts#borrowOperatingLine` | SV |
| Term loans have schedules | `#issueTermLoan`, `#serviceDueTermLoans` | SV |
| Micro-loan cap is published | `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` | SV |
| Duplicate pending disbursement is refused | `#hasPendingCreditDisbursement` | SV |
| Rating and rate derive from state | `#creditRatingFromApplications`, `#creditRateBps`, `#DEFAULT_PRIME_PCT` | SV |
| Commercial denial reason is calibrated | `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` | SV |
| Disbursements settle at their due day | `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | SV |

## Trace

- Tools: `borrow_operating_line`, `request_credit`, `request_emergency_micro` (M/A/E).
- Availability: cash need, rating, documents, caps.
- Handler mutation: line debt, term loan, scheduled item, cash.
- Night: interest and settlement sweeps.
- Persisted state: `finance.termLoans`, operating line, applications.
- Observation: credit status.
- Ledger/NAV: cash/debt balanced.
- Rejection/recovery: rating or document refusal names the remedy.

## Notes

Caller-supplied rating/prime/amount values are not accepted as underwriting truth.
