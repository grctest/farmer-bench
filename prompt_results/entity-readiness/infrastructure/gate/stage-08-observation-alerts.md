# Stage 8 — Observation and alerts

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status`, phase `'*'`, read-only by nature: condition, due day, `daysUntilDue`, `overdueDays`, failed, repair cost, `serviceFactor`, `serviceAvailable`, enabling tool | `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |
| Status enabling tool | failed → `repair_infrastructure_asset`; overdue → `inspect_infrastructure_asset`; otherwise `null` | `src/farmbench/tools/registry/infrastructure.ts:405-410` | source-verified |
| Field gate disclosure | a field-scoped asset adds `blockingCode`, failed ids/kinds, scope and repair tool when the access gate blocks | `src/farmbench/tools/registry/infrastructure.ts:426-439` | source-verified |
| Observation assets | `observation.infrastructure.assets` carries `{id, kind, conditionPct, dueDay, failed}` for every registered asset | `src/farmbench/engine/observe-views.ts:2288-2296`; type `src/farmbench/engine/observe.ts:2630-...` | source-verified |
| Asset watch | every asset yields one typed row; a gate maps to watch kind `gate` with `affects: ['theft']`, `serviceState` blocked/degraded/ok and an enabling tool (status / inspect / repair) | `src/farmbench/engine/observe-views.ts:1947-1985`, `:2079-2148`, `:2232-2253` | source-verified |
| Watch bounds | 48 rows, 8 paused order ids per row, deterministic sort (blocked first) | `src/farmbench/engine/observe-views.ts:1924-1936`, `:2218-2229` | source-verified |
| Notice enabling tool | `INFRASTRUCTURE_FAILED → repair_infrastructure_asset` in the notice map; emitted notices also carry `enablingTool` directly | `src/farmbench/engine/observe-alerts.ts:3840`; `src/farmbench/engine/infrastructure-assets.ts:3341-3367` | source-verified |
| Failure alert | `get_security_status`/`securityAlerts` name a failed perimeter asset and the repair tool | `src/farmbench/engine/farm-security.ts:560-596` | source-verified |
| Deadline wall | infrastructure inspections are **not** on `namedDeadlines`; disclosure is the status tool, asset watch and the Night due notice | `src/farmbench/engine/observe-alerts.ts:512-...` | source-verified |

## Trace

The agent can read a gate's condition and due day from `get_infrastructure_status` at any phase, from `observation.infrastructure.assets`, and from the `gate` asset-watch row; when overdue the watch row and the status rows name `inspect_infrastructure_asset`, and when failed they name `repair_infrastructure_asset`. The Night pass posts `INFRASTRUCTURE_INSPECTION_DUE` / `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_FAILED_GATE`. No due date is hidden; the only friction is that the inspection deadline is not mirrored onto the deadline wall (it is reachable through three other reads), which is noted but not ranked.
