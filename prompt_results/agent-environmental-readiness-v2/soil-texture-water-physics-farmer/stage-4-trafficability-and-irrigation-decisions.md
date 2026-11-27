# Stage 4 — Trafficability and irrigation decisions

**Question:** does texture change work windows and irrigation need? **Verdict: partial — trafficability math is texture-derived but the wet gate is unreachable; irrigation scheduling is exposed but not texture-driven by infiltration.**

## Design intent
`lat.md/weather.md#Work windows` describes two trafficability gates (frozen and ~95% field capacity) and notes the wet threshold is rarely reached. `lat.md/land-water.md#Water rights` + `#Irrigation timing` cover water rights, well capacity, stage-weighted demand and windows; `lat.md/tool-domains.md#Schema fallbacks` requires expressible irrigation args.

## What works
- `isTrafficable` uses `plantAvailableWaterFraction` (< 0.95) and a 2 °C soil-temperature floor (`src/farmbench/engine/soil.ts:575-583`); the span is texture-derived, so the computation is texture-aware. `soilTrafficabilityReason` is called in observations (`observe-views.ts:1183`).
- Irrigation tools are registered and schema-expressible: `irrigate_field`, `schedule_irrigation`, `set_variable_irrigation`, `schedule_fertigation`, `manage_water_ops` (`src/farmbench/tools/input-schema-fallbacks.json`), with engine helpers `wellCapacityMm`, `irrigationStageWeight`, `irrigationWindowAdvice`, `sensorIrrigationAdvice` (`lat.md/land-water.md#Water rights`, `#Irrigation timing`, `#Farm utilities`).
- Work windows combine trafficability with smoke/lightning and are exposed via `manage_work_windows` (`lat.md/weather.md#Work windows`).

## What is broken for an AI agent
- **The wet trafficability gate is unreachable**: probe max waterMm 139 mm vs field capacity 200 mm → PAW ≤ 0.49, far below 0.95. Every unfrozen day is trafficable regardless of texture; `lat.md/weather.md#Work windows` already concedes this. Texture therefore does not change work windows in practice.
- **Irrigation need is not texture-driven on the input side**: with texture-blind infiltration (stage 2), the moisture deficit the agent reasons about is not a function of texture-limited rain entry. `sensorIrrigationAdvice` reads hidden moisture with probe-dependent error, not a published texture-derived budget.
- `waterBudget` in `FieldObservation` (rights/used/well capacity, `lat.md/observe` surface) is present but does not carry a texture-derived "days to wilting" or "net irrigation requirement" figure.

## How to fix
1. After fixing infiltration, calibrate the wet trafficability threshold (or base it on WFPS/pond depth) so a multi-day rain can close a field for a bounded window; assert a seeded wet-window work block.
2. Add a `soilWaterBudget` read-out (FC, WP, current mm, days-to-wilting at current ET0, texture-limited infiltration capacity) to `get_field_status`, and have `irrigationWindowAdvice` consume it so the agent's irrigation timing is genuinely texture-aware.
3. Add a seeded sand-vs-clay irrigation-counterfactual showing different irrigation need and yield under identical weather.
