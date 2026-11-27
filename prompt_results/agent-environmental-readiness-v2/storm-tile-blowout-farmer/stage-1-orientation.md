# Stage 1 — Orientation

Question: does the agent see tile condition, drainage capacity and sediment status?

## Design intent

`lat.md/land-water.md#Drainage` publishes `effectiveDrainageCoefficientMmPerDay`, blowout and sediment helpers; `lat.md/tool-catalog.md#Observation and memory` lists `get_field_status` (1.5) and `get_drainage_risk`.

## What works (source-verified)

- `src/farmbench/engine/observe-views.ts:2232-2274` publishes per-field `tileBlowoutProbability` (from `tileBlowoutProbability`), `effectiveDrainageCoefficientMmPerDay(drainage) * 10`, `waterwaySedimentLossForField(...)`, `trafficabilityReason`, and an enabling tool of `repair_tile` when installed/blown or `install_tile` otherwise (`:2265-2274`).
- `src/farmbench/engine/observe.ts:765-781` declares `tileBlowout` and `solarMjToday` on field observations, and `:748` declares `trafficabilityReason`.
- Tools are exposed: `install_tile` (`tools/registry/field-work.ts:885`), `repair_tile` (`tools/registry/infrastructure.ts:885`), `manage_water_ops` block/unblock reaching `setOutletBlocked` (`lat.md/land-water.md#Water operations`) and `get_drainage_risk` (fallback key `['action','fieldId','field_id']`).
- Fallback keys include `depthM`, `drainageCoefficientMmPerDay`, `spacingM`, `tileCondition`, `waterwayCondition`, `waterwayFraction` for `install_tile`, so native callers can specify a design (`input-schema-fallbacks.json:tools.install_tile`).

## What is broken / missing for an AI agent

- `effectiveDrainageCoefficientMmPerDay` is multiplied by 10 in the status row (`:2265`, `:595`), with no unit label in the response; an agent cannot tell whether the number is mm/day or mm/tick without reading source.
- `tileCondition` and `waterwayCondition` are not published directly in the compact field status, so an agent cannot see why a coefficient fell after a storm.

## How to fix

- Publish `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition`, `outletBlocked` and `assetServiceFactor` as named fields, removing the ×10 magic scaling or documenting it.
