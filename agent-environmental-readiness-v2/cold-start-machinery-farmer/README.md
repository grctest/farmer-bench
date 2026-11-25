# Cold-start machinery farmer — agentic readiness audit (v2, original re-analysis)

## Verdict

**Partially ready.** The cold-start tech tree is now wired end-to-end: `isFreezingSeason(day, temperatureC)` is temperature-driven in the live path, `coldStartFailureRisk` (0.25 for summer diesel on a freeze day) is called by the machinery tick, starting machines enter the fuel regime with a full tank, and cold-season wear is genuinely doubled (`COLD_WEAR_MULTIPLIER = 2`). Night cold-soak also degrades unstored machines, and `refuel(grade:'winter')` clears the risk. **Core remaining gap: the hazard only adds to the breakdown roll while a machine is actively working that tick, and frozen soil blocks most fieldwork, so cold-start failures rarely trigger in a normal year; no fixed-seed cold-readiness driver or counterfactual proves profit.**

Method: docs first, then current-source caller tracing and read-only inspection of the canonical opening fleet. No live provider; no source/lat changes.

## Lens

Cold-weather machinery failure: does freezing weather truly disable equipment (and cost money), or is it a notice? Out of scope: crop marketing, livestock, energy.

## Key design docs

- `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics`, `#Acquisition and auctions`.
- `lat.md/season-workflows.md`, `lat.md/cli-and-operations.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- `lat.md/weather.md#Daily weather`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/tools.md#Observations`.

## Key source symbols

- `src/farmbench/engine/machinery.ts#FROZEN_WORK_TEMPERATURE_C` (`:77`), `#COLD_WEAR_MULTIPLIER` (`:83`), `#isFreezingSeason` (`:920`), `#coldStartFailureRisk` (`:978`), `#machineColdExposureLossPct` (`:992`).
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:130`; cold risk `:180-184`, hazard `:203-216`, wear `:217`, breakdown `:219-247`, wear apply `:248`), `#applyMachineColdExposure` (`:1058`), `#applyFuelColdNotice` (`:861`).
- `src/farmbench/engine/scenario.ts:344-373` (starting fleet fuel tanks).
- `src/farmbench/tools/registry/machinery.ts:185-299` (`get_machinery_status`), `tools/registry/machinery-logistics.ts:195-334` (`refuel` winter grade).
- `src/farmbench/engine/observe.ts#buildObservation` (`infrastructure.machines` `:943-951`), `observe-alerts.ts:882-900`.
- `src/farmbench/tools/input-schema-fallbacks.json` (keys `refuel`, `get_machinery_status`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Freezing detection](stage-2-freezing-detection.md)
3. [Cold-start risk](stage-3-cold-start-risk.md)
4. [Breakdown hazard](stage-4-breakdown-hazard.md)
5. [Wear](stage-5-wear.md)
6. [Mitigation](stage-6-mitigation.md)
7. [Profit](stage-7-profit.md)

## What works

- `get_machinery_status` publishes `freezing`, `freezingBasis`, `coldStartRiskPct`, `fuelTankL`, `winterDiesel`, `laidUp`; observation publishes `infrastructure.machines.coldStartRiskPct/laidUp/freezing` and a ≥25% cold-start alert.
- `COLD_START_UPSET_PCT` (the prior 5% module-local const) no longer exists; the exported `coldStartFailureRisk` returns 0.25 for summer diesel and is wired at `machinery-system.ts:181-184`.
- Starting machines receive `fuelTankL`/`fuelCapacityL` from the equipment catalog (`scenario.ts:344-373`), so the cold path is live from day 1 — previously dormant until refuel.
- `wearFactor = freezing ? 2 : 0.5` at `machinery-system.ts:217`; night cold-soak loss scales with sub-zero severity and risk.
- Winter fuel is reachable via `refuel(grade:'winter')` with a closed schema and a full-tank swap.

## What is broken / missing

- **Medium-High:** the +0.25 cold risk is added only when `operatingOrder` progressed hours on that exact tick (`machinery-system.ts:160-166`); frozen soil generally blocks fieldwork, so the breakdown path rarely fires. Overnight cold-soak damage is the more reliable consequence.
- **Medium:** the cold-start alert's `enablingTool` is `configure_machine`, not `refuel`/`lay_up_machine` (`observe-alerts.ts:882-900`).
- **Medium:** no fixed-seed cold-readiness driver or counterfactual; `ENVIRONMENTAL_LENSES` has no cold/wear lens.
- **Low:** `daysUntilFreezingSeason` is calendar-only while live detection is temperature-based.

Full details: [findings-and-fixes.md](findings-and-fixes.md).
