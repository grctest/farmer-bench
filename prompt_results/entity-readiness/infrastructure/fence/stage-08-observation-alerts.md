# Stage 8 — Observation and alerts

**Result: Functional** (rich status tool + alerts); the compact projection omits overdue days and enabling tool (F-07, Low).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status` (action `get_infrastructure`, phase `*`) | `src/farmbench/tools/registry/infrastructure.ts:364` | source-verified |
| Status fields | Full asset spread + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, and field gate data | `src/farmbench/tools/registry/infrastructure.ts:373-413` | source-verified |
| Alert codes | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_<KIND>`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` | `src/farmbench/engine/infrastructure-assets.ts:3197-3223`, `:1356`, `:1827` | source-verified |
| Alert enabling tool | `observe-alerts.ts` maps `INFRASTRUCTURE_FAILED` to `repair_infrastructure_asset` | `src/farmbench/engine/observe-alerts.ts:3292` | source-verified |
| Projection | `assets` array has id, kind, conditionPct, dueDay, failed | `src/farmbench/engine/observe-views.ts:1873-1882` | source-verified |
| Projection gaps | No `overdueDays`, no `enablingTool`, no repair cost | `src/farmbench/engine/observe-views.ts:1873-1882` | source-verified |
| Security alert | Failed perimeter assets surfaced with repair requirement | `src/farmbench/engine/farm-security.ts:585-593` | source-verified |

## Trace

An agent can discover every fence's condition, due day, overdue days, failed state, service factor and next enabling tool through `get_infrastructure_status`, and alerts carry kind-specific codes. Hidden due dates are therefore not a problem at the status-tool level.

**Gap (F-07):** the always-on observation projection (`observe-views.ts:1873`) exposes only a subset of the asset, omitting `overdueDays` and `enablingTool`. An agent reading the observation rather than calling the status tool must recompute overdue days (and will hit the F-03 clock error). The prompt's "remaining caveat: no `assets` array" is **stale** - the array exists at `:1873`. Low severity.

Notice volume: failed assets re-emit `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_<KIND>` every Night; unique ids keep it valid but noisy. Low.
