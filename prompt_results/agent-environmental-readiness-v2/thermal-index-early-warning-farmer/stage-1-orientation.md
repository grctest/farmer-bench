# Stage 1 — Orientation

**Design intent.** `lat.md/weather.md#Daily weather` defines seeded `tMaxC`/`tMinC` with humidity and wind; `lat.md/livestock-systems.md` describes thermal stress and herd hazards; `lat.md/tools.md#Observations` requires the agent to see danger before loss.

**Exposed / reachable / functional.** `dailyWeather` (`weather.ts:103-148`) produces real `tMaxC`, `tMinC`, `windMs` and `relativeHumidityPct`; `weatherForRunDay` applies the climate regime. `get_weather_forecast` (`tools/registry/observe.ts:412`) exposes 7-day forecast intervals including humidity and wind, so the agent can compute indices itself. The computed indices now arrive pre-digested in `buildObservation`: `herdDecisionProjection` (merged at `observe.ts:1283`) supplies `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold` per herd (`observe-views.ts:1350-1362`, typed at `observe.ts:214-218`), and `get_herd_status` supplies a `thermal` sub-object with both indices, both danger flags, `heatThreshold`, `coldThreshold` and `shelterKind` (`tools/registry/foundation.ts:376-388`).

**Broken / missing.** There is no `thermal` alert in `environmentalReadinessAlerts` (`observe-alerts.ts:738`), so a danger flag only appears if the agent inspects a herd view — nothing proactively flags an impending cold snap or heat day. The observation uses today's weather, which is in time for the same-day Night loss, but no deadline/risk framing or enabling tool accompanies it.

**Fix.** Add `thermal:heat_danger` and `thermal:cold_danger` alerts to `environmentalReadinessAlerts` (or a per-herd thermal alert), each with `enablingTool: 'manage_livestock'` and the current `shelterKind`.
