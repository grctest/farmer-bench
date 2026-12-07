# Stage 2 — Planting into a rain-prone window

The agent plants a crop while the forecast is wet, binding seed, machine and operator through a planting work order.

## What works

- Soil-temperature gates exist in two forms: the legacy `soilTemperatureGate` over `PLANTING_SLOPES` (`src/farmbench/engine/timing-curves.ts:212-224`) and the calibrated `calibratedPlantingSoilTempGate` over `CALIBRATED_PLANTING_WINDOWS` (`src/farmbench/engine/timing-curves.ts:453-465`). Corn/soybean gate at 10 °C; potato at 7.2 °C.
- Late-planting loss is priced by `calibratedPlantingYieldFactor` (`src/farmbench/engine/timing-curves.ts:433-450`) with per-tier `lossPerDay`; final-planting coverage voids insurance past the deadline (`finalPlantingCoverage`, `src/farmbench/engine/timing-curves.ts:1019-1029`).
- The planting tool enforces trafficability before binding: `FIELD_NOT_TRAFFICABLE` with the `soilTrafficBlock` reason unless overridden (`src/farmbench/tools/registry-work-order-planting.ts:797-807`).
- Planter depth and population affect stand through `planterDepthFactor` / `populationYieldFactor` (`src/farmbench/engine/timing-curves.ts:789-832`).

## What is broken or missing for an AI agent

- The agent can see today's rain but the crust event is driven by 48 h accumulation *after* planting (`CRUSTING_EMERGENCE.windowHours = 48`, `src/farmbench/engine/timing-curves.ts:471-478`). Nothing in the planting tool warns "this planting window overlaps a forecast 25 mm/48 h event", even though `get_weather_forecast` exists. The crust decision is therefore reactive.
- `PLANTING_SLOPES` values are explicitly "provisional ... pending calibration" (`src/farmbench/engine/timing-curves.ts:33-37`), and `crustingStandFactor` hardcodes `'loam'` regardless of field texture (`src/farmbench/engine/timing-curves.ts:244`). The alias is advisory, but a caller that uses it silently mis-prices silt-loam/clay fields. (Low, F-6.)

## What is live

Planting binds real seed inventory or posts a seed expense (`src/farmbench/tools/registry-work-order-planting.ts:437-461`, `:491-560`), so a replant later costs real seed again.
