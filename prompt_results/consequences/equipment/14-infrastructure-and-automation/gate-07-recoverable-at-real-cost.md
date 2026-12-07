# Gate 7 — Recoverable at real cost

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `repair_infrastructure_asset`, `repair_structure`, outlet clearing, `serviceAutomationAsset`, sensor replacement/recalibration, energy build/retire |
| Handler | `repairInfrastructureAsset` (`infrastructure-assets.ts:964`), `serviceAutomationAsset` (`automation-assets.ts:462`), `recalibrateSensor` (`sensor-irrigation.ts:286`) |
| Engine mutation | condition restored toward 100; drift reduced; `assetServiceFactor` restored |
| Scheduler / Night caller | ledger posting |
| Persisted state | repaired condition, reduced drift, retained history |
| Observation | result data with costs |
| Recovery action | listed above |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repairs/maintenance debit, cash credit |
| Exact source symbol | `repairInfrastructureAsset`, `recalibrateSensor` |
| Evidence class | source-verified |

Recovery is bounded and priced; recalibration writes drift toward zero but never fully erases it (`SENSOR_RECALIBRATION_DRIFT_RETAINED_SHARE = 0.25`, `:51`), preserving history.
