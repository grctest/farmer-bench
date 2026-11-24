# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.1 asks whether `get_field_status`, `get_climate` and forecast reads reveal GDD progress, soil-temperature gates and per-crop optimum windows.

## Current state

**Works (source-verified, runtime not re-probed).** `get_field_status` publishes `soilTempC`, `gddAccrued`, `crop` stage, `emergedPlantsPerAcre`, `replantRecommended`, `crustLossPct`, `frostDamagePct`, `floweringHotDays` and `predictedFloweringDay` (`src/farmbench/tools/registry/observability.ts:172-233`). `get_climate` and `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:421-481`) expose forecasts. `get_crop_guide` publishes GDD targets (`observability.ts:640-650`).

**Broken/missing.** PW-02 (High): no tool publishes the optimum start/end run days, min soil temperature or final planting deadline; `get_crop_guide` has no `plantingWindows` payload and `buildObservation` has no planting deadline. The prompt only says "Plant inside the crop window" (`src/farmbench/providers/prompt.ts:110`). The agent must guess the calendar from raw GDD/soil temp.

## Fix

Expose `plantingWindows` from `PLANTING_SLOPES`/`FINAL_PLANTING_DAYS` on `get_crop_guide`, add a named deadline, and print open windows in the prompt. Exact fix in `findings-and-fixes.md`.

## Verdict

Raw weather/phenology reads are good; the decision calendar itself is invisible.
