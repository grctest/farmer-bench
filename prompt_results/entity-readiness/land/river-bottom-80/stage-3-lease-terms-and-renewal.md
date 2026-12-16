# Stage 3 — Lease terms and renewal (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `createLeaseAgreement` builds terms; `LEASE_NOTICE_DAY = 185`; installments on days 1 and 215 (`splitLeaseRent`); Night `leaseRentNight` pays them and docks landlord standing 4 on a late one.
- Renewal `renewLeasesOnNoticeDay`; missed notice rolls with `missedNoticeRecurrenceDay`; renegotiation is `pending` for 14 days then expired via `financial-lifecycle.ts`, and `renegotiateLeaseRent` decides.
- Termination notices are term-scoped and cleared when consumed.
- Trace: `lease-engine.ts`, `leases.ts`, `finance/obligations-night.ts#leaseRentNight`.
