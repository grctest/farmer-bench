# Stage 5 - Booking, lead time and capacity

Verdict: **Functional.** There is no bookable inspector capacity, no invented slot limit, and repeat enrollment is idempotent.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No inspector booking tool | grep: no `hire_inspector` | source-verified |
| No per-agent slot limit | `apply_certification` has no capacity predicate beyond phase | source-verified |
| Repeat enrollment of the same active program is refused | `registry/certification.ts:120-134` (`ALREADY_ENROLLED`) | source-verified |
| Acres bounded by the farm total | `:135-150` | source-verified |
| Fee is integer cents: per-acre x acres | `createCertificationApplication:800-805` (safe-integer check) | source-verified |
| Fee debits cash once at enrollment | `registry/certification.ts:196-212` | source-verified |
| A second enrollment cannot stack premiums | `certificationPremiumPct` takes the max (`:270-275`) | source-verified |
| Reinstatement fee is integer cents | `certificationReinstatementFeeCents:894-906` | source-verified |

## Trace

`apply_certification` -> definition lookup -> acres validation -> fee -> ledger -> application persisted. `reinstate_certification` -> suspended check -> fee -> ledger -> status restored.

## Notes

- Lead time is the transition, not a queue: 0/2/3 years by program.
- A caller can enroll after a harvest with no records and still pay; the consequence is the audit, not a booking refusal.
