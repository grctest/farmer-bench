# Mud-trafficability machine-wear farmer — agentic readiness audit (v2)

## Verdict

**Fieldwork blocking and weather-driven wear are live; the profit evidence is a proxy and some gating relies on a persisted flag.** Soil reason codes are real, work windows close, the scheduler pauses blocked orders (with an actionable enabling tool), and muddy/frozen work adds 2.5×/1.6× wear plus 15%/5% fuel uplift. Gaps: the scheduler reads `field.trafficable` rather than calling `isTrafficable(soil)` at activation, `machineFuelBurnL` itself has no weather term, and the committed lens is a 1-day compaction/condition proxy.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. Pure-function probes were run with Node's TS stripper; no live provider was invoked; nothing outside this folder was modified. Claims are labelled **source-verified** / **runtime-probed**.

## Lens

Mud, frost and machine wear only: does saturated/frozen soil block fieldwork and add wear/fuel, or is it advisory? Out of scope: nutrient math, pest control, marketing.

## Key design docs

- `lat.md/crops.md#Soil` — `isTrafficable`, `soilTrafficabilityReason`, soil physics.
- `lat.md/machinery-labor.md#Machinery wear` / `#Fuel and logistics` — wear, burn, breakdowns.
- `lat.md/weather.md#Work windows` — smoke/lightning/trafficability windows.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — field/machinery groups and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:462-472`), `#isTrafficable` (`:630-632`), `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (`:400`, 0.85), `#TRAFFICABILITY_MAX_WFPS` (`:408`, 0.75).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (`:866` settlement call, `:955-970` trafficability, `:1050-1058` writes `field.trafficable`).
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` (`:122-175`), `#workWindowGate` (`:183-201`).
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:599`; trafficability pause `:824-849`; resume `:1328+`).
- `src/farmbench/engine/machinery.ts#applyMachineWear` (`:232-255`), `#weatherWearMultiplier` (`:152-175`), `#terrainFuelUplift` (`:178-197`), `#machineFuelBurnL` (`:1280-1304`).
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:217`; weather context `:309-315`; wear `:382,416`; fuel uplift `:332-351`).
- `src/farmbench/engine/observe-alerts.ts:1120-1126` — mud-work-hours alert with `get_field_status`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#fieldLens` (`:425`), lens entry (`:965-971`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Trafficability](stage-2-trafficability.md)
3. [Work windows](stage-3-work-windows.md)
4. [Scheduling](stage-4-scheduling.md)
5. [Wear and fuel](stage-5-wear-and-fuel.md)
6. [Consequence](stage-6-consequence.md)
7. [Profit](stage-7-profit.md)

## What works

- `get_field_status` publishes `trafficabilityReason`, `tileBlowout` and `solarMjToday` (`observe.ts:748-781`) plus `field.trafficable` (`observe-views.ts:1616`); `get_machinery_status` publishes `mudWorkHours`.
- Frozen (<2 °C) and wet (0.85 available-water fraction or 0.75 WFPS) are both blocking reasons; tile drainage can reopen a field.
- Scheduler pauses untrafficable work with `WORK_ORDER_PAUSED` and `advance_one_day` as enabling tool, then auto-resumes when conditions clear.
- Runtime probe: `weatherWearMultiplier({waterFraction:0.9}) = 2.5`, frozen `= 1.6`, forced wet `= 3.75`; `terrainFuelUplift` muddy `= 0.15`.

## What is broken / missing

- **High:** profit lens is a 1-day compaction/condition proxy (`lifecycle-drivers-environmental.ts:965-971`), not a muddy-season run.
- **Medium:** `runScheduler` gates on the persisted `field.trafficable` boolean, not `isTrafficable(field.soil)` at activation; states without an agronomy tick keep `trafficable: true`.
- **Medium:** `machineFuelBurnL` has no weather parameter; the uplift lives in `terrainFuelUplift` and is applied only by `createMachinerySystem`.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
