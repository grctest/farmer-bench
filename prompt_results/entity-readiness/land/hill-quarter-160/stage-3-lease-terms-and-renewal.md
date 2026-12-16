# Stage 3 — Lease terms and renewal (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- `createLeaseAgreement`; notice day 185; installments days 1/215; Night `leaseRentNight` pays and docks standing 4 on late rent.
- Renewal on notice day; missed-notice recurrence; renegotiation pending → 14-day expiry → decision.
- Trace: `lease-engine.ts`, `leases.ts`, `finance/obligations-night.ts#leaseRentNight`.
