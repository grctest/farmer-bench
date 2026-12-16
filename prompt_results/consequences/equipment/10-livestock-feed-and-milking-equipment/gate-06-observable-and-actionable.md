# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_machinery_status`, `get_upkeep`, `manage_dairy status`, `get_herd_status`, `get_herd_health_status`, `get_observation` |
| Observation/alert | tank temperature/dump notice, SCC band, missed milking, bad ration, overdue service, grounded machine; `bulkTankObservation` |
| Recovery action | named (`manage_dairy treat_mastitis/cool`, `repair_machine`, `service_automation`, `mix_tmr`) |
| Buyer/disposal gate | hold/quarantine reasons visible |
| Ledger/NAV | read-only |
| Exact source symbol | `dairy-operations.ts#bulkTankObservation` |
| Evidence class | source-verified |

**Verdict: PASS.**
