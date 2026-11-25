# Stage 1 — Orientation

Question: does the agent see which machines are idle and their lay-up state?

## Design intent

`lat.md/tool-catalog.md#Machinery and labor` and `lat.md/tools.md#Observations`: machinery status and compact views report condition, capacity and readiness.

## What works

- `src/farmbench/tools/registry/machinery.ts:185-299` (`get_machinery_status`) returns per machine `outOfService`, `readyTick`, `fuelTankL`, `inFuelRegime`, `freezing`/`freezingBasis`, `coldStartRiskPct`, `laidUp`, `layUpYearIndex`, `layUpDay`, `condition`, `resaleValueCents`, `fullConditionValueCents`. An agent can therefore see which machines are stored and which are exposed.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.machines` with `laidUp`, `freezing`, `coldStartRiskPct`, `mudWorkHours` (`:943-951`, assembled `:1324`); `observe-alerts.ts:892-900` emits a `machine:laid_up` notice.
- `get_enterprise_status`/`get_field_status` schemas are generated from the common arg set (`input-schema-fallbacks.json`), and `get_machinery_status` accepts `machine_id`.

## What is broken / missing

- There is no explicit `idle`/`active` field: idleness must be inferred from `outOfService`, `readyTick` and work orders. The handler also does not publish `layUpRequested` before the night pass completes the lay-up, so a request made during the day is invisible until the following observation.
- The `machine:laid_up` alert names `configure_machine` (`observe-alerts.ts:898`) instead of `lay_up_machine`, so the enabling hint is wrong.

## How to fix

- Add `idle`, `layUpRequested` and `coldExposureCount` to `get_machinery_status` and `infrastructure.machines`.
- Change the laid-up alert's `enablingTool` to `lay_up_machine`.
