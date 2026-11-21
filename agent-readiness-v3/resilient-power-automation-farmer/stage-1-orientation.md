# Stage 1: Orientation — can the agent see power and automation?

## Intended behavior

`[[lat.md/land-water#Farm utilities]]` says the power seam is exposed by `report_grid_outage` and `get_power_status`, with grid supply or an automatic-transfer generator with fuel counting as available. `[[lat.md/tool-catalog#Info, compliance, and systems]]` places power, automation and advanced systems in the operations/observe tool groups. `[[lat.md/tools#Observations]]` promises a compact observation that grounds the agent before acting, including opportunities, deadlines, work orders and alerts. A resilient-operation agent should therefore be able to see grid state, generator fuel, standing rules, installed automation assets and failed infrastructure before a critical system stops.

## What works now

- `get_power_status` (`src/farmbench/tools/registry/operations.ts:712-726`) returns the live `power` seam and a derived `available` boolean. Seed-1 probe on a fresh run: `{"power":null,"available":true}`; after a reported outage: `gridUp:false, generatorKw:0, generatorFuelL:0, autoTransfer:false, outageDaysRemaining:3, available:false`; after buying the generator: `generatorKw:20, generatorFuelL:200, autoTransfer:true, available:true`.
- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:666-680`) lists installed assets and the full published `AUTOMATION_ASSET_PROFILES` table (capital, maintenance, power, residual labour, scale gates).
- `get_machinery_status` returns the fleet and yard-fuel state; `get_sensors` (`src/farmbench/tools/registry/observability.ts`) lists installed sensors and the sensor catalog; `get_infrastructure_status` (`src/farmbench/tools/registry/infrastructure.ts:151`) lists registered assets with condition, due day, repair cost and failed flag.
- All are registered and phase-accessible (`get_power_status` is phase `*`, so readable in reflection/night sessions).
- Tool argument schemas for these reads are generated from `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:148-155`); no required arguments are missing.

## What is broken or missing now

- **RP-05 (Medium) — the default observation is blind to resilience.** A seed-1 `get_observation` probe after buying a generator, reporting a 5-night outage and setting an irrigation timer returned keys: `yearIndex, day, phase, tick, date, cashCents, opportunities, domains, capacity, ..., workOrders, alerts, deadlines, activity, rumours`. There is **no** `power`, `generator`, `outage`, `fuel`, `automation`, `infrastructure`, or `sensor` key, and `alerts` was empty despite the active outage and the standing rule. `buildObservation` (`src/farmbench/engine/observe.ts:831-889`) only special-cases proposed/paused work orders; it does not project the power seam, automation assets, or failed-infrastructure state. The agent only sees a critical system stop if it proactively calls a dedicated status tool.
- **RP-11 (Low) — `get_grid_status` is not a power read.** `src/farmbench/tools/registry/observability.ts:376-395` describes it as "Grid geometry + work-order coverage per field, paginated" and its seed-1 output is `{"grids":[{"fieldId":"F-001","grid":null,...}]}`. An agent searching for grid-power status by name will get spatial raster data, not `gridUp`. `get_power_status` is the correct tool; the collision is undocumented.
- **No early fuel warning.** `get_power_status` reports the current litre count but nothing derives "nights of cover" or warns as the reserve runs down; `buildObservation` emits no warning when `generatorFuelL` is low or `powerAvailable` is false during an outage.

## Exact fixes

1. Add a compact `power` and `automation` view to `src/farmbench/engine/observe.ts#buildObservation`: `gridUp`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`, `available`, `rules` (id/kind/enabled), installed asset kinds with `conditionPct`. Keep it additive so unpowered runs hash unchanged.
2. Emit an alert when `power.gridUp === false && !powerAvailable(state)` with `enablingTool: 'buy_automation'` and/or when `generatorFuelL` covers fewer than the remaining outage nights, and when any installed automation asset reaches `conditionPct <= 0` with `enablingTool: 'service_automation'`.
3. Rename `get_grid_status` to `get_spatial_grid_status` (keeping an alias) or add an explicit `description` cross-reference to `get_power_status` at `src/farmbench/tools/registry/observability.ts:383-384`.
