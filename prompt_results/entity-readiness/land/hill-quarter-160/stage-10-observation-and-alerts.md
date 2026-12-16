# Stage 10 — Observation and alerts (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- `get_field_status` publishes soil class, features and condition; `get_land_auctions` lists the parcel; bounded observation notices/deadlines; lease and zone alerts.
- Trace: `observability.ts#get_field_status`, `observe.ts#buildObservation`.
