# Stage 10 — Observation and alerts (field zones)

Verdict: **Fully functional** [source-verified].

- `get_field_status` publishes the zone model and condition; `buildObservation` is bounded by `MAX_OBSERVED_NOTICES` and `NEAR_TERM_DEADLINE_DAYS`; `zoneBriefingAlerts` names lagging zones and the next enabling tool under `realism_v1`; lease alerts are wired.
- Trace: `observe.ts#buildObservation`, `realism/zone-observation.ts#zoneBriefingAlerts`.
