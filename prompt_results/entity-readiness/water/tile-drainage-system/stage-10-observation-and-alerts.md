# Stage 10 — Observation and alerts (tile drainage)

Verdict: **Partially functional** [source-verified].

- `get_drainage_status` publishes grid, condition, effective coefficient, ponding and blowout/outlet state with repair tool hints.
- **TD-02 (Medium)**: the winterisation alert fires on dryland fields with no irrigation system (shared FW-01), adding noise to the observation.
- Trace: `tools/registry/observability.ts:2512`, `observe-alerts.ts:1262`.
