# Gate 6 — Observable and actionable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `get_power_status`, structure/infrastructure status, market status, water status |
| Handler | `powerLoadSheddingPolicy` (`power-system.ts:741`), `lowGeneratorReserveAlert` (`:776`), `waterSystemStatus` (`water-operations.ts:247`) |
| Engine mutation | read-only |
| Scheduler / Night caller | notices emitted on mutation |
| Persisted state | notices |
| Observation | `STRUCTURE_STORM_DAMAGE` names write-down and `repair_structure`/`repair_infrastructure_asset` (`infrastructure-assets.ts:1357`); `FUEL_TANK_LEAK` names repair (`machinery-system.ts:2181`); `GENERATOR_LOW_RESERVE` with `enablingTool: refuel_generator` (`power-system.ts:763`) |
| Recovery action | named on each notice |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a |
| Exact source symbol | `lowGeneratorReserveAlert`, `applyStructureWeatherDamage` notice |
| Evidence class | source-verified |

Cause, ids and enabling tool are disclosed. `powerLoadSheddingPolicy` publishes the skip-all load-shedding mode so order/status callers cite one authority (`:730`).
