# Stage 6 - Distress interaction

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial` registered |
| Reachable | Pass - M/A/E where eligible |
| Executed | Pass (source) - caps, period interest, rating events |
| Effective | **Partial** - permanent unconsented-debt marker (`LEND-01`) |
| Observable/recoverable | Partial - denial provenance exists; marker has no cure |
| Settled/durable | Pass (source) - once per period |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Micro cap is published | `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` | SV |
| Micro interest once per 10 days | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest`; `TermLoanState.microInterestChargedThroughDay` | SV |
| Overdraft distress once per year | `src/farmbench/engine/credit.ts#applyOverdraftDistress` | SV |
| Rating events are recorded | `#applyRatingEvent` | SV |
| Commercial denial is recorded | `#commercialDenialOnRecord` | SV |
| Disbursements settle once | `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | SV |

## Trace

- Tools: micro, returned payment, supplier hold, denial record.
- Availability: cap/eligibility.
- Handler mutation: loan, rating, hold.
- Night: interest and distress.
- Persisted state: term loans, rating band.
- Observation: credit status.
- Ledger/NAV: cash/debt.
- Rejection/recovery: cap exceeded.

## Notes

The borrow handler writes the marker while still returning `OK` (`src/farmbench/tools/registry/finance.ts:459`), so the distress consequence is invisible at draw time and permanent later.
