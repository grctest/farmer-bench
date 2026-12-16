# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_machinery_status`, `get_field_status`, `get_storage_status`, `get_observation` |
| Handler | observe/machinery projections |
| Observation/alert | harvest-window deadlines, moisture/readiness explain block (`observe-views.ts#harvestExplainView`), `COMBINE_SETTINGS_LOSS`, `SERVICE_DUE`, `MACHINE_GROUNDED`, storage-heating alerts, bin-entry safety. |
| Recovery action | named tools (`repair_machine`, `calibrate_equipment`, `unload_grain`, `dry_batch`) |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `observe-views.ts#harvestExplainView` |
| Evidence class | source-verified |

**Verdict: PASS.** Cause, ids and limiter shares are disclosed before the irreversible lot is priced.
