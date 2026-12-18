# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_storage_status`; `get_bin_safety_status`; `get_infrastructure_status`; `manage_storage bin_prep_status`/`estimate`; `get_observation` alerts/notices. |
| Registration/availability predicate | Read-only, phase `*` (storage/operations/observe domains). |
| Handler | `infrastructure.ts#get_bin_safety_status` (L508); storage status/observation slices (`observe-views.ts`); `observe.ts#buildObservation`. |
| Engine mutation | Read-only projections of persisted state. |
| Scheduler/Night caller | Notices are written by the Night passes (`WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_HEATING_CONTAGION`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `STORAGE_PEST_SPREAD`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_*`). |
| Persisted state | Read only. |
| Observation/alert | Heating estimate publishes the grain temperature source (`recorded` vs `provisional_assumption`); bin-entry denial reasons per lot; safe moisture; capacity/overfill; due inspection; failed structure; mixing spread; grade decay; pest exposure. |
| Recovery action | `manage_storage`, `repair_structure`, `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `assign_bin_observer`. |
| Buyer/disposal gate | n/a (read-only). |
| Ledger/NAV settlement | n/a (read-only). |
| Exact source symbol | `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status`; `src/farmbench/engine/observe.ts#buildObservation`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.** The alerts exist with severity, ids and causes, and most enabling tools resolve. Three do not resolve to a working remedy: the dust notices name `repair_infrastructure_asset`, which cannot reduce dust load (F-06-04); `DRYER_BROKEN` names `repair_infrastructure_asset` for a non-infrastructure dryer (F-06-01); `AUTOMATION_DRYER_UNSERVICED` names `manage_storage`, which has no service action (F-06-01). The `WET_HOLDING_LIMIT` notice carries no `enablingTool` at all (helper-only note).
