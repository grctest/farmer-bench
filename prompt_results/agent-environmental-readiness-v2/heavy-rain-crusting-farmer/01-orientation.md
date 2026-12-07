# Stage 1 — Orientation

What the agent should see before planting: recent rain, soil temperature, trafficability, and each field's exposure.

## What works

- `get_field_status` publishes per-field `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `waterFilledPoreSpace`, `trafficabilityReason`, `stoneLoad`, `compaction`, `seedbedQuality`, `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` and `replantRecommended` (`src/farmbench/tools/registry/observability.ts:617-646`).
- `trafficabilityReason` comes from the single authority `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464-474`), distinguishing `frozen` (<2 °C), `saturated` (water fraction/WFPS gates) and `trafficable`.
- `get_climate` exposes the current weather, `forecastBand` (wet/dry/transition, streak lengths, `pWetTomorrow`, regime) and per-field trafficability rows (`src/farmbench/engine/observe-views.ts:1783-1816`).

## What is broken or missing for an AI agent

- The published `rainMmLast24h` / `rainMmLast48h` are only refreshed on the **night** tick (`src/farmbench/engine/agronomy.ts:1508-1510` → `nextFieldRainAccumulator`, `src/farmbench/engine/weather.ts:107-121`). A morning crust event after rain shows on the stand's tick-fresh `crustRain48hMm` but not on these field reads until night. (Medium, see findings F-3.)
- `get_field_status` has no explicit "crust risk" or "replant window closes on day N" field; the agent must infer from `crustLossPct` and `replantRecommended`. The dedicated view is only in `get_replant_advice`.

## What is live

Crust loss is real state, not a notice: `crustEmergenceFactor` multiplies the physical quality product (`src/farmbench/engine/agronomy.ts:1768-1771`) and reduces `emergedPlantsPerAcre` (`src/farmbench/engine/crop-zones.ts:1595-1602`). Orientation is sufficient to *notice* a problem; it is not sufficient to *time* it intra-day.
