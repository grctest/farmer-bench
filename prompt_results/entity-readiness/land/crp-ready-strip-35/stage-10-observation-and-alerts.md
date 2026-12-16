# Stage 10 — Observation and alerts (`crp_ready_strip_35`)

Verdict: **Partially functional** [source-verified].

- `get_field_status` publishes the program flag; auctions list the parcel; observation notices/deadlines plus lease/zone alerts are wired.
- **Gap CRP-B (Medium)**: `crpEnrollmentEffects` feeds only the `enroll_crp` response, while `crpRentalNight` recomputes from persisted state; the agent sees a display projection, not the settlement inputs, and there is no CRP-specific NAV bucket.
- Trace: `programs.ts#crpEnrollmentEffects`, `finance/transfers-night.ts#crpRentalNight`, `scoring.ts#computeNav`.
