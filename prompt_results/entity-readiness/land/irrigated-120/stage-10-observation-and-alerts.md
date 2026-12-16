# Stage 10 — Observation and alerts (`irrigated_120`)

Verdict: **Fully functional** [source-verified].

- `get_field_status` publishes A+ class and pivot feature (catalog fallback); auctions list the parcel; observation carries bounded notices/deadlines plus lease/zone alerts; water status publishes field water service and next rejection codes.
- Trace: `observability.ts:540-612`, `observe.ts#buildObservation`, `observe-alerts.ts#fieldDecisionProjection`.
