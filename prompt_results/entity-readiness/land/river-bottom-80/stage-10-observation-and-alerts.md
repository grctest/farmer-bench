# Stage 10 — Observation and alerts (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `get_field_status` publishes soil class, catalog features (including `flood_risk`) and the flood advisory; `get_land_auctions` lists it; `buildObservation` carries bounded notices and near-term deadlines; lease-notice and zone-briefing alerts are wired.
- Trace: `tools/registry/observability.ts:540-612`, `src/farmbench/engine/observe.ts#buildObservation`.
