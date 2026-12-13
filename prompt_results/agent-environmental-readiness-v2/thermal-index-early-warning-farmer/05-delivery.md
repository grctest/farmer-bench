# Stage 5 - Delivery

Do the indices and danger flags reach the agent through observation and tools
before losses?

## What works

- The herd observation publishes `thi`, `windChillC`, `heatDanger`,
  `coldDanger` and `thermalThreshold` (`observe-views.ts:3548-3570`), and
  `get_herd_status` publishes the same plus thresholds and shelter
  (`foundation.ts:567-598`).
- Two forward heat-window alerts exist: broilers (32 C within three days,
  `observe-alerts.ts:2890-2913`) and feedlots (35 C within five days,
  `observe-alerts.ts:2914-2942`), each naming `manage_livestock`.
- The `COLD_STRESS_DANGER` notice is emitted by the Night tick
  (`livestock-tick.ts:303-315`) and routed to `manage_livestock`
  (`observe-alerts.ts:3864`).
- The advisory tool surface exists (`manage_livestock` actions `shelter` and
  `microclimate`, `livestock.ts:97`).

## What is broken or missing

1. **The broiler heat-window alert can throw past year end and crash the
   observation.** The loop resolves `clock.day + offset` for offset 0..3 with
   `yearIndex: clock.yearIndex` (`observe-alerts.ts:2894-2900`).
   `weatherForRunDay` throws when the day is above 365 because
   `weatherForStateRead` returns undefined after `dailyWeather`'s 1..365 guard
   (`weather.ts:374-381, 2035-2065, 1974-1986`). On the last days of the year -
   guaranteed on day 365 - any broiler herd makes `buildObservation` throw.
   The adjacent feedlot loop has the intended guard (`if (targetDay > 365)
   break`, `observe-alerts.ts:2918-2919`). Severity: High.
2. **The danger booleans carry no enabling tool.** The readouts publish
   `heatDanger`/`coldDanger` without one (`observe-views.ts:3559-3568`,
   `foundation.ts:575-590`), even though the notice map already knows
   `COLD_STRESS_DANGER -> manage_livestock` (`observe-alerts.ts:3864`).
   Severity: Low.
3. **Two forecast surfaces for the same alert family.** The broiler alert reads
   actual future weather (`weatherForRunDay`) while the feedlot alert reads the
   noisy `forecastWeatherWithConfidence`. Severity: Low.
4. **Delivery is observation-only.** There is no dedicated thermal-advisory
   tool: the agent must read the herd block or status, and no tool input key
   exposes the indices.

## Fixes

- Mirror the feedlot guard in the broiler loop, or resolve the target as an
  absolute day with year rollover.
- Add `heatEnablingTool: 'manage_livestock action:microclimate'` and
  `coldEnablingTool: 'manage_livestock action:shelter'` beside the flags.
- Use one forecast surface for both heat-window alerts and mark it
  `forecastBasis`.
- Register a small thermal-advisory read (or include the block in a tool that
  native callers already use) with the same thresholds.
