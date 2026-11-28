# Stage 1 — Orientation

**Question:** does the agent's status view surface purchasable info tools, their costs and enabling actions before any spend?

## What works

- `lat.md/tool-catalog.md#Info, compliance, and systems` and `lat.md/information-programs.md#Sensors and subscriptions` promise a priced information economy. `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`) describes owned sensors, active subscriptions, scouting precision, trial estimates and forecast calibration, and `src/farmbench/engine/observe.ts#buildObservation` surfaces readiness/opportunities with `enablingTool` hints. **[source-verified]**

## What is broken / missing

- `get_value_of_information` publishes no `costCents`, `ownerHours` or realized ROI, so an agent cannot compare spend vs return from the descriptive view alone (F3, LOW). **[source-verified]**

## How to fix

- Append published costs and `enablingTool` per portfolio row in `src/farmbench/tools/registry/info-value.ts#get_value_of_information`, or add a `get_information_roi` read that diffs a scripted A/B.
