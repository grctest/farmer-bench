# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_infrastructure_status`, `get_drainage_status`, `get_power_status`, `get_automation_status`, `get_sensors`, `get_observation` |
| Observation/alert | due/failed notices with ids and repair tool; `automationAssetConditionAlerts`; `lowGeneratorReserveAlert`; `waterOpsAlerts`; `predationAlerts` |
| Recovery action | each names the enabling tool |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `automation-assets.ts#automationAssetConditionAlerts` |
| Evidence class | source-verified |

**Verdict: PASS.**
