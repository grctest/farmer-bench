# Stage 1 — Orientation

Question: does the agent see grid state, fuel and automation rules?

## Design intent

`lat.md/land-water.md#Farm utilities` says `report_grid_outage` and `get_power_status` expose the power seam; `lat.md/tools.md#Observations` says compact views expose farm truth.

## What works

- `src/farmbench/tools/registry/operations.ts:728-746` registers `get_power_status` (`phase '*'`) returning `power: state.extendedSystems?.power ?? null` (gridUp, generatorKw, generatorFuelL, autoTransfer, outageDaysRemaining, `cause`, export meter) and `available: powerAvailable(state)`.
- `src/farmbench/tools/registry/machinery.ts` `get_machinery_status` exposes machinery condition/fuel; `src/farmbench/tools/registry/operations.ts:667-699` `get_automation_status` exposes asset/profiles and `loadWithinBackup`.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.power` (`gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `:957-962`, assembled `:1324`) and `src/farmbench/engine/observe-alerts.ts:911-920` publishes a high-severity `power:outage` alert naming `get_power_status`, plus `lowGeneratorReserveAlert` (`:459-479`) naming `refuel_generator`.
- Fallback schemas: `input-schema-fallbacks.json` gives `get_power_status → ['action']`, `get_automation_status` common keys, and `report_grid_outage → ['action','days']`.

## What is broken / missing

- `get_automation_status` (`operations.ts:669-699`) does **not** return `state.automation.rules` — the agent can see installed assets and load but not the standing rule ids/triggers it is supposed to keep safe.
- The compact observation's `power` block omits `generatorKw`, `autoTransfer`, `loadWithinBackup` and `exportMeterKwh`, so a text-only agent must call `get_power_status` to know whether the generator can carry the load.

## How to fix

- Include `rules` (`id`, `kind`, `enabled`, `triggerPct`, `fieldId`) in `get_automation_status` data.
- Add `generatorKw`, `autoTransfer`, `loadKw`, `loadWithinBackup`, `exportMeterKwh` to `infrastructure.power` in `buildObservation`.
