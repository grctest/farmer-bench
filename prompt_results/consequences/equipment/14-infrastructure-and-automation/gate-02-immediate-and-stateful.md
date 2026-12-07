# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Night failure pass; inspect/repair; outage report; sensor drift |
| Handler | `advanceInfrastructureNight` (`infrastructure-assets.ts:3093`), `applyInfrastructureServiceDerates` (`infrastructure-service.ts:259`), `reportGridOutage` (`power-system.ts:227`), `advanceSensorDriftNight` (`sensor-irrigation.ts:96`) |
| Engine mutation | `asset.failed`/`conditionPct`; `field.infrastructureServiceFactor`; `power.gridUp`; `sensor.drift` |
| Scheduler / Night caller | `runNightAutomations` (`automation.ts:501`), `machinery-system.ts:685` |
| Persisted state | asset rows, field factors, power, sensors |
| Observation | kind-specific failure notice with ids (`infrastructure-assets.ts:1357` pattern), drift notice (`sensor-irrigation.ts:137`) |
| Recovery action | repair/service/recalibrate |
| Buyer / disposal gate | n/a |
| Ledger / NAV | NAV via condition; maintenance/sensor costs |
| Exact source symbol | `applyInfrastructureServiceDerates` |
| Evidence class | source-verified |

The first effect is a persisted mutation of asset condition/failed, field derate, power or drift.

## Caveat
Predation risk is the exception: fence failure does not mutate it (F14-1).
