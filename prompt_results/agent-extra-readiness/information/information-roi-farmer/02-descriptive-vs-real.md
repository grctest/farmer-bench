# Stage 2 — Descriptive vs real

Is `get_value_of_information` descriptive only, and which tools actually purchase?

## What works — suspected seam confirmed

- `infoValueToolEntries` (`src/farmbench/tools/registry/info-value.ts:34-124`) is read-only: `get_value_of_information` returns `state` unchanged (`line 92`) and only projects `activeSensors`, `activeSubscriptions`, scouting history, `stripTrialEstimate` and `forecastCalibrationReport`. Its description explicitly says "This is descriptive only." **[source-verified]**
- The other three entries (`list_sensors`, `get_strip_trials`, `set_marketing_plan`) are clones of implemented tools from `infoEconomyToolEntries` via `implementedTool` (`info-value.ts:18-30`); `set_marketing_plan` writes only a plan record, not a purchase. **[source-verified]**
- Real purchase tools live in `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:255`): `buy_sensor` (259), `subscribe` (407), `scout_field_visit` (535), `run_strip_trial` (704). **[source-verified]**

## What is broken / missing

- `get_value_of_information` reports trial estimates and scouting precision but no cost/ROI comparison; an agent cannot see which purchase would pay for itself without cross-referencing catalog prices. **[source-verified]**

## Fix

Add `costCents`, `ownerHours` and `enablingTool` fields to each portfolio row in `get_value_of_information` so the descriptive view can drive a spend decision.
