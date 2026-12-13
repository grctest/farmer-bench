# Stage 1 - Orientation

Goal: the agent sees the cold forecast, wind-chill, herd status, feed and bedding reserves and
housing capacity - winter pressure versus supply - before the cold night.

## What the agent can read

- `get_herd_status` (`tools/registry/foundation.ts#herdStatus`):
  - `thermal`: `thi`, `windChillC` (`coldStressIndex(tMinC, windMs)`), `heatDanger`,
    `coldDanger` (`stressIsDangerous(..., 'cold')`), `coldThreshold`
    (`COLD_DANGER_WINDCHILL_C` = -12 C), `shelterKind`;
  - `reserves`: feed/water cover days and frozen-water fraction from
    `livestock-reserves.ts#reserveQualityReport`;
  - `water`: reserve, drinkable share, `heaterEffective`, frozen fraction from
    `water-operations.ts#waterSystemStatus`;
  - `housing`: mode, housing id, kind, occupancy and capacity;
  - `care`, `bcsTrend`, `newborn`, `herdRationStatus`, `offers` and alerts.
- `get_winter_ration` (`tools/registry/field-work.ts`, order 24.9, phase `*`) returns the
  per-head hay, silage, bedding and frozen-water projection with `enablingTool:
  'manage_livestock'` and `heatingEnablingTool: 'manage_water_ops'`.
- `get_inventory` exposes straw-bedding lots; `get_observation` carries freeze/cold alerts
  (`water:freeze:<herd>` names `manage_water_ops`; the tick's `COLD_STRESS_DANGER` notice).
- Housing controls: `create_housing` and `move_herd` (`tools/registry/housing.ts`).

## What works

- Dangerous wind-chill is visible today, with the threshold and the shelter kind.
- Housing occupancy/capacity and reserves are in one read, so crowding and feed pressure are
  visible before the night.
- The winter-ration projection is available and names its enabling tools.

## What is broken or missing

- The water read inside `get_herd_status` is regime-blind: `waterSystemStatus` derives the
  frozen fraction from `dailyWeather(seed, day)` without the persisted climate regime,
  while the thermal block uses `weatherForStateRead`. Under a cold or wet regime the
  planned frozen share differs from the tick's. The `tMinC` fallback is `10` when the
  weather read fails, so an unresolvable day reads as warm instead of failing closed. See
  CW-05.
- No forecast-driven cold alert exists: `COLD_STRESS_DANGER` is raised on the completed
  night and the observation shows only today's wind-chill. See CW-06.
- The ventilation/bedding inventory is not summarized as a winter-readiness line; the agent
  must query inventory and housing separately.
- The `get_herd_status` cover days use the baseline daily feed, not the winter-uplifted
  need. See CW-07.

## Evidence

`src/farmbench/tools/registry/foundation.ts#herdStatus` (280-330, 351-380, 560-600),
`src/farmbench/engine/water-operations.ts#waterSystemStatus` (272-312),
`src/farmbench/tools/registry/field-work.ts#get_winter_ration` (1839-1900),
`src/farmbench/engine/livestock-depth.ts#coldStressIndex` (289-296).
