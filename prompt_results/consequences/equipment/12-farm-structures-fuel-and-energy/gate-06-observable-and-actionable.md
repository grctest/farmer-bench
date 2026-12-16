# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_observation`, `get_power_status`, `get_machinery_status`, `manage_greenhouse status` |
| Observation/alert | storm damage notice with structure id; incident alerts; `lowGeneratorReserveAlert`; `waterSystemStatus`; automation condition alerts mapped to resolving tools. |
| Recovery action | named (`repair_structure`, `respond_to_incident`, `refuel_generator`, `service_automation`). |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `power-system.ts#lowGeneratorReserveAlert`; `automation-assets.ts#automationAssetConditionAlerts` |
| Evidence class | source-verified |

**Verdict: PASS.**
