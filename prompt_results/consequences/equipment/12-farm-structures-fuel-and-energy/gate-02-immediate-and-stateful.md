# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Storm/flood events; fuel delivery; outage report; structure repair |
| Handler | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`), `applyFloodAssetExposure` (`:1641`), `applyYardTankLeak` (`machinery-system.ts:2130`), `reportGridOutage` (`power-system.ts:227`) |
| Engine mutation | structure `condition`/`resaleValueCents`; asset `conditionPct`; diesel lot `quantity`/`valueCents`; `power.gridUp`/`outageDaysRemaining` |
| Scheduler / Night caller | `events.ts:1183`, `advancePowerNight`, `applyYardTankLeak` |
| Persisted state | `StructureState`, `infrastructure.assets`, inventory diesel lot, `extendedSystems.power` |
| Observation | `STRUCTURE_STORM_DAMAGE` (`:1356`), `FUEL_TANK_LEAK` (`machinery-system.ts:2181`) |
| Recovery action | `repair_structure`, `repair_infrastructure_asset`, `refuel_generator` |
| Buyer / disposal gate | n/a |
| Ledger / NAV | NAV follows `resaleValueCents` / lot `valueCents` |
| Exact source symbol | `applyStructureWeatherDamage` |
| Evidence class | source-verified |

First material effect changes persisted condition, stored quantity, fuel reserve or power state, not just a counter.
