# Stage 1 - Orientation

What the agent can read before committing seed: field trafficability, soil
temperature, recent rainfall, crust telemetry, population and replant advice.

## What works

- `get_field_status` returns a `FieldObservation` that carries
  `trafficable`, `trafficableSourceTick`/`trafficableAsOf` and
  `soilTemperatureC` (`src/farmbench/engine/observe.ts:960-991`,
  projected at `src/farmbench/engine/observe-views.ts:2742-2744`). The agent
  can therefore see the two gates that matter for planting after rain.
  `source-verified`.
- A standing crop's `crustLossPct`, `crustRain48hMm` and
  `replantRecommended` are projected next to the stand
  (`src/farmbench/engine/observe-views.ts:3235-3243`), and
  `emergedPlantsPerAcre`/`targetPlantsPerAcre` are carried by the same
  telemetry (`src/farmbench/engine/crop-zones.ts:1796-1814`).
  `source-verified`.
- `get_replant_advice` is a read-only `observe` tool (order 1.95) that returns
  crop, planting day, emerged plants, target, `targetSource`, `crustLossPct`,
  `replantRecommended`, `replantFeasible` and the enabling tool
  (`src/farmbench/tools/registry/observability.ts:2741-2823`).
  `source-verified`.
- Work-window assessment combines smoke, lightning and field trafficability
  and is exposed by `manage_work_windows`
  (`lat.md/weather.md#Work windows`; `src/farmbench/engine/work-windows.ts`).
  `historical` + `source-verified` for the registry entry.

## Gaps

- Trafficability is only as fresh as the last agronomy pass; the observation
  publishes `trafficableAsOf` so an agent can tell, but nothing blocks a
  planting order on a stale value beyond the order-time
  `soilTrafficabilityReason(field.soil)` check
  (`src/farmbench/tools/registry-work-order-planting.ts:832-842`).
- Recent rainfall is only visible indirectly (stand `crustRain48hMm`,
  `seasonPrecipMm`). There is no first-class field rain gauge read in the
  observation, so an agent that has not yet planted has no crust-relevant rain
  history for the field. `source-verified` (absence in `observe-views.ts`).

## Agent consequence

Orientation is usable: the agent can see trafficability, temperature and, once
a stand exists, the crust/population picture. It cannot pre-score a rain-prone
window from field rain history alone; it must use the forecast
(`lat.md/weather.md#Forecasts`) and the planting-date curve.
