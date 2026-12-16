# Stage 3 — Rent and renegotiation

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `request_rent_renegotiation`, `leaseRentNight` and `payableLeaseInstallmentCents` handle day-1/day-215 installments, flex/crop-share exclusion, accepted/refused offers, parcel rent sync, improvement compensation and shortfall?

## Trace

| Element | Value |
|---|---|
| Public tools | `request_rent_renegotiation`, `decide_rent_renegotiation` (orders 108/108.5) |
| Night | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (350); installments only when `clock.day === 1 || clock.day === 215` (`LEASE_RENT_DAYS` line 59)
| Installment | `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` (441) by day; once keys per lease/year/day; shortfall seeds the payment-failure candidate, docks landlord standing 4 points once, and books the uncovered remainder
| Renegotiation | `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` (999), `#expireRentRenegotiationsForState`
| Improvement comp | `#leaseImprovementCompensationCents` (665) advisory only
| Persisted state | agreements, requests, applications
| Ledger/NAV | rent posting or payable
| Invariant | finance invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable **partial**; Settled pass; Repeatable pass.

## Gaps
- FL-1: a lease created on day 216 skips the year-215 installment entirely (the pass only acts on the exact days), with no catch-up or overdue row.
- FL-2: repeated renegotiations are not bounded per lease/year, so each accepted offer can move rent and standing again.
