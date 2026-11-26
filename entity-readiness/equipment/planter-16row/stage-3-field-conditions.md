# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional (for the gates that exist).** Trafficability refusal, forced-work weather wear and forward-looking soil/weather readouts are live; these gates apply to any wide implement including the 12.2 m planter.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Untrafficable `plant` refused | `createPlantingWorkOrder` `tools/registry-work-order-planting.ts:532-534` → `FIELD_NOT_TRAFFICABLE` | source-verified | PASS |
| Traffic override priced | `WorkOrderEffectData.trafficOverride` `engine/scheduler/work-orders.ts` (+ `lat.md/scheduler.md:11`); `forcedWorkWeatherContext` `engine/scheduler/index.ts:1563-1578` | source-verified | PASS |
| Weather wear mud ×2.5 / frozen ×1.6 / forced ×1.5 | `MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER:81`, `FORCED_WORK_WEAR_MULTIPLIER:89`, `weatherWearMultiplier` `engine/machinery.ts:95-118` | source-verified | PASS |
| Cold-season wear factor 2 vs 0.5 | `COLD_WEAR_MULTIPLIER` `engine/machinery.ts:83`; `createMachinerySystem` `engine/machinery-system.ts:218` | source-verified | PASS |
| Agent sees soil temp/moisture/trafficability | `get_field_status` / `get_observation` via `engine/observe.ts#buildObservation`; `soilTrafficabilityReason` `engine/soil.ts` (`lat.md/crops.md:11`) | source-verified | PASS |
| 9 ac/h risk-weighted window | Catalog rate unused for work rate (F2) | source-verified | FAIL (see stage 5) |

## Full trace

- **Public tool / action + exact schema:** `plant_field` (`tools/registry/field-work.ts:90-113`), generated schema keys include `fieldId`, `trafficOverride`, `forecastMinC`, `frostOverride`, `implementWeightKg`, `tyrePressureKpa` (`tools/input-schema-fallbacks.json`); read tools `get_field_status`, `get_weather_forecast` via `engine/observe.ts`.
- **Registration / availability predicate:** `fieldWorkToolEntries` (`tools/registry.ts:134`), `availableToolsForState` phase filter `:498-517`.
- **Handler:** `createPlantingWorkOrder` `tools/registry-work-order-planting.ts:385-1123`; trafficability check `:532-534`.
- **Engine mutation:** no state mutation on rejection (returns original `state`); forced work stamps `effectData.trafficOverride` `:911`; wear/fuel applied in tick.
- **Scheduler / Night caller:** `createMachinerySystem` `engine/machinery-system.ts:150-309`; `applyMachineWear` with `weather` `:232,249`; scheduler `weatherWearMultiplier` `engine/scheduler/index.ts:1578`.
- **Persisted state + invariants:** `mudWorkHours`, `weatherWearDeltaPct` persisted `engine/machinery.ts:189-196`; validated indirectly by non-negative sweeps `engine/state/invariants.ts:896-904`.
- **Observation / alert:** `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, `freezing` `tools/registry/machinery.ts:285-287,204-205`; `buildObservation` publishes work-order notices.
- **Ledger / NAV settlement:** forced work fuel/wear costs posted by `postWorkOrderCosts` `engine/scheduler/index.ts:1579-1585`; NAV haircut via `realisticResaleValueCents` `engine/machinery.ts:305-315`.
- **Exact source symbols:** `engine/machinery.ts#weatherWearMultiplier:95`, `#terrainFuelUplift:121`, `#COLD_WEAR_MULTIPLIER:83`; `engine/machinery-system.ts#createMachinerySystem:144`; `engine/scheduler/index.ts#runScheduler` (forced weather `:1563-1578`); `tools/registry-work-order-planting.ts#createPlantingWorkOrder:385`.
- **Evidence class:** source-verified; no runtime probe.
