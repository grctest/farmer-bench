# Gate 3 — Progressive and bounded

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Ongoing neglect, repeated storms, sustained outage, repeated passes |
| Handler | `infrastructureServiceFactor` (`infrastructure-service.ts:124`), `advancePredationNight` (`predation.ts:666`), `wellCapacityMm` (`water-rights.ts:283`), `accrueSensorDrift` (`sensor-irrigation.ts:71`) |
| Engine mutation | service linear 0..1; predation probability capped 0.2; drift capped 1; outage ≤ 30 days |
| Scheduler / Night caller | Night ticks |
| Persisted state | condition, predation, drift, power |
| Observation | alerts |
| Recovery action | repair/service/recalibrate |
| Buyer / disposal gate | n/a |
| Ledger / NAV | integer cents |
| Exact source symbol | `infrastructureServiceFactor`, `predationRisk` |
| Evidence class | source-verified |

Decay, overdue debt, flood/escape risk, drift and outage cost all worsen under explicit clamps and integer settlement.
