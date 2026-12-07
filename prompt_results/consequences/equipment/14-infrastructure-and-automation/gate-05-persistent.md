# Gate 5 — Persistent

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Any infrastructure/automation/sensor/power action across rollover |
| Handler | Persisted `InfrastructureAssetState`, `field.*ServiceFactor`, `power`, `SensorState.drift`, `HerdState.predation` |
| Engine mutation | none cleared at year boundary; `normalizeWater` touches only `WaterState` |
| Scheduler / Night caller | rollover |
| Persisted state | condition, failed, dueDay, registration year, blockage stamps, drift, predation events |
| Observation | status rows |
| Recovery action | same tools |
| Buyer / disposal gate | resale by condition |
| Ledger / NAV | no silent reset |
| Exact source symbol | `infrastructureOverdueDays` |
| Evidence class | source-verified |

Escape liability (predation events/movements) and outage debt persist on herd/power records.
