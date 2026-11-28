# Stage 08 — Observation and alerts

Verify status/alerts disclose condition, due day, overdue days, failed state and the next enabling tool. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Status tool | tools/registry/infrastructure.ts `get_infrastructure_status` rows incl. condition/due/overdue/failed | source-verified | complete |
| Observation | engine/observe.ts `buildObservation` infrastructure rows and notices | source-verified | present |
| Alerts | `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` with enabling tool | source-verified | specific |
| Defect | due notice re-emitted nightly with fresh id (see stage 03) | source-verified | friction |

## End-to-end trace

- **Exposed**: read-only status tools, phase '*'
- **Reachable**: available whenever the domain is active
- **Executed**: reads persisted asset state
- **Effective**: agent can see due day and enabling tool
- **Observable**: yes, apart from repeated due notices
- **Settled / durable**: read-only; no posting
- **Repeatable**: stable across ticks

## Verdict

Partially functional. Finding: LANE-04 (Medium, open).
