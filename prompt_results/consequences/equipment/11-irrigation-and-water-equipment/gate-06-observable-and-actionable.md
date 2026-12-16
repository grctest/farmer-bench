# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_water_status`, `manage_water_ops status`, `get_field_status`, `get_drainage_status` |
| Observation/alert | `irrigate` gate rejection sentence for each code, `waterOpsAlerts`, `waterSystemStatus` supply/freeze, `winterisationStatus`, `burstPipeOutcome`, infrastructure notices |
| Recovery action | named (`buy_water_right`, `repair_burst_pipe`, `repair_infrastructure_asset`, `servicePivot`, `manage_water_ops heater`) |
| Buyer/disposal gate | drought outlet advisory |
| Ledger/NAV | read-only |
| Exact source symbol | `observe.ts#FieldWaterServiceObservation`; `observe-alerts.ts#fieldDecisionProjection` |
| Evidence class | source-verified |

**Verdict: PASS.** Every rejection code maps to a sentence; the sensor confidence is disclosed.
