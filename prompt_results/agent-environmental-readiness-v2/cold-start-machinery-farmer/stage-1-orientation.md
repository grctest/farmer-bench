# Stage 1 — Orientation

Question: does the agent see machine condition, fuel and freezing-season state?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` and `lat.md/tool-catalog.md#Machinery and labor`: machinery tools report condition/fuel; `lat.md/tools.md#Observations` publishes readiness views.

## What works

- `src/farmbench/tools/registry/machinery.ts:185-299` (`get_machinery_status`) returns per machine: `condition`, `engineHours`, `outOfService`, `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `inFuelRegime`, `usableFuelL`, `lowFuelReserve`, `freezing` (`:276`), `freezingBasis` (`:277-278`), `coldStartRiskPct` (`:279-281`, computed from the live `coldStartFailureRisk` when no stamp exists), `laidUp`/`layUpYearIndex`/`layUpDay` (`:282-284`), `weatherWearDeltaPct`/`mudWorkHours` (`:285-286`). The handler derives temperature from `weatherForRunDay` (`:192-204`).
- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.machines` with `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours` (`:943-951`, assembled `:1324`).
- `src/farmbench/engine/observe-alerts.ts:882-900` emits a medium alert when `coldStartRiskPct >= 25`, plus a `laidUp` notice; `noticeEnablingTool` maps `MACHINE_BREAKDOWN` → `repair_machine` (`:1411`).
- Fallback schemas expose `machine_id`, `field_id` etc. for `get_machinery_status` and `grade`, `litres`, `machineId` for `refuel` (`input-schema-fallbacks.json`).

## What is broken / missing

- The cold-start alert names `configure_machine` as its enabling tool (`observe-alerts.ts:889`) even though the real mitigations are `refuel(grade:'winter')` and `lay_up_machine`. A text-only agent following the alert would call an unrelated configuration tool.
- `coldStartRiskPct` is emitted by the machinery tick only when a machine has actually worked on a freezing day (`machinery-system.ts:232,250`); before that, the tool computes it live from the current weather (`:279-281`), so the observed number can differ from the stamped one.

## How to fix

- Change the cold-start alert's `enablingTool` to `refuel` (with a secondary `lay_up_machine`).
- Persist `coldStartRiskPct` at the first freezing night regardless of field work, so observation and settlement agree.
