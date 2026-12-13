# Stage 8 — Observation and alerts

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status`, phase `'*'`: condition, due day, days until due, overdue days, failed, repair cost, service factor, service availability | `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |
| Water-specific readout | pump/well rows add `waterServiceAvailable` from `infrastructureKindFactor` | `src/farmbench/tools/registry/infrastructure.ts:419-425` | source-verified |
| Enabling tools | failed → repair; overdue → inspect; else null | `src/farmbench/tools/registry/infrastructure.ts:405-410` | source-verified |
| Observation assets | `observation.infrastructure.assets` = id, kind, condition, due day, failed for every registered asset | `src/farmbench/engine/observe-views.ts:2288-2296` | source-verified |
| Asset watch | pump/well map to watch kind `pump` with `affects: ['irrigation']`, service state and enabling tool | `src/farmbench/engine/observe-views.ts:1947-1985`, `:2123-2148` | source-verified |
| Watch bounds | 48 rows, deterministic blocked-first ordering | `src/farmbench/engine/observe-views.ts:1924-1936`, `:2218-2229` | source-verified |
| Notice enabling tool | `INFRASTRUCTURE_FAILED → repair_infrastructure_asset`; notices also carry the field directly | `src/farmbench/engine/observe-alerts.ts:3840`; `infrastructure-assets.ts:3341-3367` | source-verified |
| Stock-water notice | `STOCK_WATER_PUMP_FAILED` names the failed ids and the repair tool | `src/farmbench/engine/livestock-tick.ts:417-446` | source-verified |
| Water status tool | `get_water_status` publishes the water system status (structure condition, pump service, failed ids) | `src/farmbench/tools/registry/foundation.ts:340-370` | source-verified |
| Deadline wall | infrastructure inspections are not `namedDeadlines`; disclosure is the status tool, asset watch and Night notice | `src/farmbench/engine/observe-alerts.ts:512-...` | source-verified |

## Trace

The agent can see a pump's condition, due day and overdue state at any phase through `get_infrastructure_status`, the `assets` projection and the `pump` watch row; a failure additionally appears as `INFRASTRUCTURE_FAILED(_PUMP)`, as `STOCK_WATER_PUMP_FAILED` on the herd Night tick, and as `IRRIGATION_ASSET_FAILED` at order time. Every refusal names `repair_infrastructure_asset` (or `inspect_infrastructure_asset` when merely overdue). No due date is hidden; only the deadline-wall mirror is absent, which is noted but not ranked.
