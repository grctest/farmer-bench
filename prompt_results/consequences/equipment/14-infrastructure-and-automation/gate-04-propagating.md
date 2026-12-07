# Gate 4 — Propagating

**Verdict: Pass for fields, water, power, automation; Fail for fence→predation (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Failed drainage/pump/generator; blocked outlet; drifted sensor |
| Handler | `drainageAssetServiceFactor` (`infrastructure-service.ts:212`), `pumpDependentOrdersGate` (`infrastructure-assets.ts:2587`), `powerAvailable` (`power-system.ts:215`), `sensorIrrigationAdvice` (`sensor-irrigation.ts:197`) |
| Engine mutation | tile coefficient derate; irrigation/stock-water block; automation stop; advice error |
| Scheduler / Night caller | Night automation and machinery ticks |
| Persisted state | field factors, power, drift |
| Observation | notices name ids and recovery |
| Recovery action | repair/service |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repair/energy |
| Exact source symbol | `drainageAssetServiceFactor`, `pumpDependentOrdersGate` |
| Evidence class | source-verified |

Fields, crops, livestock water, milking/cooling, power loads and shared crew capacity are reached. `predationRisk` is not reached from fence failure (F14-1).
