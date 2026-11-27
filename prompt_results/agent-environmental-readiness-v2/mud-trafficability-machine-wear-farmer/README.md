# Audit: mud-trafficability machine-wear farmer (v2)

**Verdict: Partially ready.** The trafficability block, forced-work override and weather-driven wear/fuel are live in current source; the remaining gap is that the decision is never scored — there is no patient-vs-forced counterfactual — and work windows / fit-wait primitives are only partially gated.

**Lens:** saturated/frozen soil blocks fieldwork; pushing through adds real wear and fuel. Scope is field access and machine health only (no crop marketing, livestock, energy, home life).

**Method:** original source re-analysis of the current tree; design intent from root `README.md` and non-test `lat.md/*.md` only. No live model provider invoked, no source/lat.md modifications. No `bun` binary is available in this environment, so runtime probes were not executed; all claims are source-verified with committed artifacts as profit evidence.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Trafficability](stage-2-trafficability.md)
3. [Work windows](stage-3-work-windows.md)
4. [Scheduling](stage-4-scheduling.md)
5. [Wear and fuel](stage-5-wear-and-fuel.md)
6. [Consequence](stage-6-consequence.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/crops.md#Soil` — `isTrafficable` gates fieldwork; reason helper explains a blocked field.
- `lat.md/machinery-labor.md#Machinery wear` and `#Fuel and logistics` — wear/fuel are capacity and cost constraints.
- `lat.md/weather.md#Work windows` — trafficability has frozen (<2 °C) and ~95% field-capacity gates.
- `lat.md/scheduler.md#Work orders` — `WorkOrderEffectData.trafficOverride` permits forced work at a price.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Field and animals` — tool exposure.

## Key source symbols

`soil.ts#soilTrafficabilityReason` (src/farmbench/engine/soil.ts:410), `soil.ts#isTrafficable` (:575), `machinery.ts#weatherWearMultiplier` (src/farmbench/engine/machinery.ts:95), `machinery.ts#terrainFuelUplift` (:121), `machinery-system.ts#workWeatherContext` (src/farmbench/engine/machinery-system.ts:96), `scheduler/index.ts#trafficOverrideFor` (src/farmbench/engine/scheduler/index.ts:336), `work-windows.ts#assessWorkWindow` (src/farmbench/engine/work-windows.ts:122), `observe-views.ts` field/machinery views (:1183, :1084).

## Bottom line

**Works:** real reason-specific block (`FIELD_NOT_TRAFFICABLE`) at order creation and scheduler dispatch; an explicit `trafficOverride` tool argument that converts a refusal into a costly accepted order; weather/mud/frozen multipliers wired into both machine condition and fuel ledgers; reason and `mudWorkHours` surfaced in observation; cold-start risk now called by the live machinery tick.

**Broken for an agent:** no scenario/driver proves patience beats forcing (seed 1 is unprofitable); `assessWorkWindow` closes only `outdoor` on unfit ground while spray/harvest stay open; `rest_until_fit` sleeps for *owner* recovery, not field fit; the saturated trigger is fragile because rain is applied as `precipMm/4` per phase and drained immediately; no pre-work trafficability alert.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fix order.
