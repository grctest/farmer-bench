# Stage 10 — Observation and alerts (field history)

Verdict: **Fully functional** [source-verified].

- `get_field_status` publishes the bounded four-season memory and quality consequence; `buildObservation` is capped by `MAX_OBSERVED_NOTICES` and `NEAR_TERM_DEADLINE_DAYS`; lease and zone alerts are wired with enabling tools.
- Trace: `observe.ts#buildObservation`, `realism/zone-observation.ts`.
