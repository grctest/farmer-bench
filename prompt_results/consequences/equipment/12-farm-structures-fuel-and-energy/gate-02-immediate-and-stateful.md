# Gate 2 - Immediate and stateful

First material effect must change persisted structure/asset condition, stored
lots, fuel reserve/grade, power state, shelter/capacity or liability.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Storm/flood events (engine-triggered, no caller), `protect_flood_assets`, `respond_to_incident`, `report_grid_outage`, `refuel_generator`, `manage_greenhouse`, `repair_structure`, `repair_infrastructure_asset`. Schemas as gate 1. [source-verified] |
| Registration/availability predicate | Same registry entries; `protect_flood_assets` is M/A/E and charges 25,000c only outside an active flood window, 0c inside it (`SANDBAGGING_COST_CENTS`; handler `floodWindow ? 0 : SANDBAGGING_COST_CENTS`). [source-verified] |
| Handler | `infrastructure.ts` (protect/refuel/inspect/repair), `emergency-response.ts#respondToIncident`, `operations.ts` (outage), `greenhouse.ts`, `machinery-repair.ts#repairStructureToolEntries`. [source-verified] |
| Engine mutation | `machinery.ts#applyStructureConditionWrite` writes `condition`, `resaleValueCents` and `fullResaleValueCents` in one write; `applyStructureWeatherDamage` adds `stormDamagePct`, `lastStormDamageDay`, `cause`; `applyFloodAssetExposure` adds `lastFloodDamageEventId`, clears protection; `applyYardTankLeak` rewrites the diesel lot quantity/value; `advancePowerNight` rewrites `power` and posts generator fuel; `advanceGreenhouseNight` writes fault/humidity/degreeHours and posts energy; `respondToIncident` writes incident action records and once-keyed cash. [source-verified] |
| Scheduler/Night caller | `machinery-system.ts#createMachinerySystem`, `automation.ts#runNightAutomations`, `labor-system.ts` Night passes, `events.ts#createEventSystem`, `finance/structure-wear-night.ts#structuresWearNight`. [source-verified] |
| Persisted state | Before: barn `{condition:70, resale:2,500,000}`; after one severity-1 hail: condition 30, resale recomputed from full basis, `stormDamagePct` 40, `cause: 'hail'` (source-derived: 40 = MAX_STORM_STRUCTURE_DAMAGE_PCT x 1). Fuel lot before `{quantity:1000, summer, clean}`; after a Night at tank condition 20: quantity 998, value scaled, contamination unchanged. Power before `{gridUp:true, outageDaysRemaining:0}`; after `report_grid_outage days:5`: `{gridUp:false, outageDaysRemaining:5, cause:'unspecified'}`. [source-verified] |
| Observation/alert | `STRUCTURE_STORM_DAMAGE` notice (counts + write-down + tool), `FLOOD_ASSET_DAMAGE`, `FUEL_TANK_LEAK`, `OUTAGE_FUEL_EXHAUSTED`, `GENERATOR_LOW_RESERVE`, greenhouse fault alert, incident alerts. [source-verified] |
| Recovery action | repair/protect/respond/refuel/service. [source-verified] |
| Buyer/disposal gate | Structure sale prices the written-down condition; in-use and lien refusals. [source-verified] |
| Ledger/NAV settlement | Storm/wear effects are NAV-only (resale write-down); the leak posts `repairs` + `fuel` debit / `cash` credit once per tank-year-day; generator burn posts `utilities`/`cash`; incident actions post `repairs`/`cash`; energy posts `cash`/`other_income`. [source-verified] |
| Exact source symbol | `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`; `infrastructure-assets.ts#applyStructureWeatherDamage`; `power-system.ts#advancePowerNight`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PASS.**

The first material effect is always a persisted state change, not a notice:
condition and resale move together, storm stamps and power state persist, and
the fuel lot is rewritten. One qualification belongs to F-12-01: the leak's
cash settlement is not derived from the same litres that the immediate state
mutation removes.
