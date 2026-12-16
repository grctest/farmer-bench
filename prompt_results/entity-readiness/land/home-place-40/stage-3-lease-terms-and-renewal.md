# Stage 3 — Lease terms and renewal (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Agreement creation | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` builds terms over `LEASE_TERM_START_DAY`/`LEASE_TERM_END_DAY` | Pass |
| Notice day | `LEASE_NOTICE_DAY = 185`; `leases.ts#leaseNoticeRequiredDay` is called by the engine | Pass |
| Installments | `LEASE_INSTALLMENT_DAYS = [1, 215]`; `splitLeaseRent` and invariants require two positive amounts summing to the annual rent | Pass |
| Night settlement | `leaseRentNight` pays on days 1 and 215; late installment docks landlord standing by 4 | Pass |
| Renewal | `renewLeasesOnNoticeDay`; a missed notice rolls via `missedNoticeRecurrenceDay` | Pass |
| Renegotiation | `request_rent_renegotiation` stores `pending` with a 14-day deadline; `expireRentRenegotiations` expires them via `financial-lifecycle.ts`; `renegotiateLeaseRent` decides | Pass |
| Non-destructive failure | Termination notices are term-scoped and cleared when consumed | Pass |

Trace: `lease-engine.ts`, `leases.ts`, `finance/obligations-night.ts#leaseRentNight`. No finding.
