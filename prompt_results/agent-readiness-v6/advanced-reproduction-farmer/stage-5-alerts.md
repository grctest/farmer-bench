# Stage 5 - Alerts

Are pending/overdue AI alerts, enabling follow-ups, failure recovery and status persistence real?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Surface | Engine | Persisted | Enabling tool | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Pending AI alert | `get_observation` (merged via `observe-views.ts`) | `advancedReproductionAlerts` emits one alert per incomplete protocol: `id: repro:<protocolId>`, severity `medium`, or `high` with "(overdue)" when `now > due` | reads `herd.advancedReproduction.protocols` | `get_advanced_reproduction_status` | `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` | source-verified |
| Status read | `get_advanced_reproduction_status` | lists protocols/transfers and `pending` count | same | - | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified |
| Resolution | Night | protocol completed once the AI date passes | `completed`, `succeeded` | - | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | source-verified |
| Failure recovery | - | a failed protocol is completed and the herd stays open; a new protocol may be booked (only incomplete ones block) | - | `schedule_sync_protocol` | same, `#scheduleSyncProtocol` | source-verified |
| Transfer alert | - | none: transfers have no pending/due alert | - | - | - | source-verified |

## Assessment

Pending AI alerts exist, are de-duplicated by protocol id, escalate to high when overdue, and point at the read-only status tool. Failure recovery works by re-booking after a completed-but-failed protocol. There is no alert for a successful transfer approaching parturition (the generic `scheduled` parturition row exists only as a forecast) and no pregnancy-check follow-up; these are advisory gaps rather than blockers. No separate finding beyond those already recorded.
