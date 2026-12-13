# Stage 1 - Orientation

Does the agent see daily weather, THI, wind chill, danger thresholds and herd
exposure at all?

## What works

- Daily weather is state-derived (`weatherForStateRead`/`weatherForRunDay`,
  `lat.md/weather.md#Daily weather`), and the herd observation projects
  `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold`
  whenever today's weather resolves (`observe-views.ts:3548-3570`).
- `get_herd_status` publishes the same block plus `heatThreshold`,
  `coldThreshold` and `shelterKind` (`foundation.ts:567-598`).
- The indices are exported through `livestock.ts` and the public engine barrel
  (`livestock.ts:772-782`, `public/engine.ts:374, 557, 853`), so callers outside
  the module can use them.
- The thresholds are published constants: `HEAT_DANGER_THI` = 80,
  `COLD_DANGER_WINDCHILL_C` = -12, `HEAT_STRESS_TEMP_C` = 32
  (`livestock-depth.ts:254-257`).

## What is broken or missing

1. **The readout is silently omitted when weather is unavailable.**
   `observe-views.ts:3548` and `foundation.ts:567` guard the whole block on
   `todayWeather !== undefined`/`herdWeather === undefined`, with no basis
   marker or reason - the agent cannot tell "thermoneutral" from "no data".
2. **Two heat-danger rules are published side by side** (`heatDanger` from the
   temperature rule and the `thi` value against the 80 threshold), and they can
   disagree (stage 4).
3. **The danger payload has no enabling tool** (stage 5).

## Fixes

- Publish the block with `basis: 'unavailable'` (or a reason code) instead of
  omitting it.
- Publish one heat authority, or label each flag with its basis
  (`dry-bulb-32C` vs `thi-80`).
- Add `heatEnablingTool`/`coldEnablingTool` next to the flags.
