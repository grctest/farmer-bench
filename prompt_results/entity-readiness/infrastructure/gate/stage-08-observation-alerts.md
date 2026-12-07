# Stage 8 — Observation and alerts

**Result: Functional** (rich status tool + alerts); compact projection omits overdue days and enabling tool (F-07, Low).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status` (action `get_infrastructure`, phase `*`) | `src/farmbench/tools/registry/infrastructure.ts:364` | source-verified |
| Status fields | asset spread + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, field gate data | `src/farmbench/tools/registry/infrastructure.ts:373-413` | source-verified |
| Alert codes | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_<KIND>`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` | `src/farmbench/engine/infrastructure-assets.ts:3197-3223`, `:1356`, `:1827` | source-verified |
| Alert enabling tool | `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` | `src/farmbench/engine/observe-alerts.ts:3292` | source-verified |
| Projection | `assets`: id, kind, conditionPct, dueDay, failed | `src/farmbench/engine/observe-views.ts:1873-1882` | source-verified |
| Projection gaps | no overdueDays/enablingTool/repair cost | `src/farmbench/engine/observe-views.ts:1873-1882` | source-verified |
| Security alert | failed perimeter assets surfaced | `src/farmbench/engine/farm-security.ts:585-593` | source-verified |

## Trace

`get_infrastructure_status` discloses each gate's condition, due day, overdue days, failed state, service factor and next enabling tool; alerts carry kind-specific codes. Hidden due dates are not a problem at the status-tool level.

**Gap (F-07):** the always-on projection exposes only a subset of the asset (no `overdueDays`, no `enablingTool`), so an agent reading observations rather than the status tool must recompute overdue days - and hits the F-03 clock error. The prompt's "no assets array" caveat is stale: the array exists at `:1873`. Low.

Failed assets re-emit notices every Night (unique ids); noisy but valid. Low.
