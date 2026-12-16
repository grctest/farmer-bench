# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, clear outlet, `service_automation`, `recalibrate_sensor`, `refuel_generator`, `retire_enterprise` |
| Engine | repair posts once and clears the failed flag at the engine's threshold; automation service restores condition; recalibration writes drift down for a fee; generator refuel republishes power. |
| Recovery gain | bounded. |
| Persistence | history retained. |
| Observation | receipts. |
| Buyer/disposal gate | post-repair resale. |
| Ledger/NAV | paid once. |
| Exact source symbol | `automation-assets.ts#serviceAutomationAsset`; `sensor-irrigation.ts#recalibrateSensor` |
| Evidence class | source-verified |

**Verdict: PASS**, except the dryer controller/dryer-service dead end (F-14-01).
