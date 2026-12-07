# Stage 3 - Night integration

Question: does the Night pass blend outside relative humidity and allow drift past the 78% mould threshold?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Outside RH consumed | Yes, `dailyWeather(seed, day).relativeHumidityPct` | `src/farmbench/engine/greenhouse-climate.ts:432,441`; `src/farmbench/engine/weather.ts:443-447` | source-verified |
| RH is a real generated value | Yes, bounded 30-98 with neutral 65 fallback | `src/farmbench/engine/weather.ts:467-498` | source-verified |
| Blend depends on mode | Yes, exchange 0.35 vent, 0.12 otherwise | `src/farmbench/engine/greenhouse-climate.ts:443,450` | source-verified |
| Target setpoint pulls humidity | Yes, 25% toward `targetHumidityPct` per night | `src/farmbench/engine/greenhouse-climate.ts:442,448-449` | source-verified |
| Drift can exceed 78 | Yes - e.g. outside 95%, inside 70, vent: 70+0.35*25 = 78.75; fault adds 6 | `src/farmbench/engine/greenhouse-climate.ts:444-453` arithmetic | source-verified (arithmetic) |
| Humidity bounded | Yes, clamped 30-98 | `src/farmbench/engine/greenhouse-climate.ts:444-453` | source-verified |
| Mould threshold actual | 78, strict `>` | `src/farmbench/engine/greenhouse-climate.ts:28,219,682` | source-verified |
| Field microclimate used | No - only regional `dailyWeather`, not `fieldWeather` | `src/farmbench/engine/weather.ts:843-899`; greenhouse lines above | source-verified |
| Alert on high humidity | Yes, medium severity | `src/farmbench/engine/greenhouse-climate.ts:682-689` | source-verified |
| Persisted across save | Yes, `humidityPct` on field seam | `src/farmbench/engine/state/field-state.ts:57` | source-verified |

## Per-stage trace

- **Tool / schema:** no direct tool; the pass is automatic after a mode is set.
- **Registration / availability:** runs inside the labor system (`src/farmbench/engine/systems.ts:204`).
- **Handler:** `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts:390-495`).
- **Engine mutation:** writes `humidityPct`, `degreeHours`, `beneficialReleaseRecords`, `fault` via `withClimate` (`:465-472`).
- **Scheduler / Night caller:** `runNightDomainPasses` -> `advanceGreenhouseNight` (`src/farmbench/engine/labor-system.ts:510`).
- **Persisted state / invariants:** humidity must be 0-100 (`src/farmbench/engine/state/invariants-extra.ts:1020-1021`); the pass clamps to 30-98.
- **Observation / alert:** humidity alert when `> 78` (`src/farmbench/engine/greenhouse-climate.ts:682-689`); field view publishes `humidityPct` and a disease factor (`src/farmbench/engine/observe-views.ts:2302-2314`).
- **Ledger / NAV:** energy posted in the same pass (`src/farmbench/engine/greenhouse-climate.ts:454-462`).
- **Source symbol:** `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts:390`), `dailyWeather` (`src/farmbench/engine/weather.ts:369`).
- **Evidence class:** source-verified; runtime not re-probed.

## What works

The pass is a genuine state integration: outside humidity enters with a mode-dependent exchange rate, the target setpoint pulls the inside value, a fault adds 6 points, and the result persists and drives the disease factor and the humidity alert. Closed and heat modes still exchange 12% with outside air, so a humid outside day raises inside humidity even without venting.

## What is broken or missing

1. **Regional, not field weather.** The greenhouse site's own microclimate (elevation/frost pocket, `fieldWeatherProfileForField`, `src/farmbench/engine/weather.ts:901-913`) is never applied; only the regional `dailyWeather` is read at lines 243, 277, 300 and 432. A greenhouse in a cold pocket gets the same outside RH as one on a ridge.
2. **Alert is not actionable.** The humidity alert has no `enablingTool`, unlike the fault and pest alerts (`src/farmbench/engine/greenhouse-climate.ts:683-688` vs 691-707), even though `manage_greenhouse action=climate` (vent / lower target) is the fix.
3. **Degree-hours accrue in every mode** (`:469`, `inside - 10`) but are priced only in heat mode at settlement (line 280). An agent can bank degree-hours cheaply in vent/closed mode and then switch to heat for one cold night to realize the maximum degree pressure, which is the opposite of the intended "heating protects the crop" incentive.

## Fixes

- Resolve the greenhouse's own `FieldWeatherProfile` and pass it through `weatherForField` before blending, so outside RH/temperature reflect the site.
- Add `enablingTool: 'manage_greenhouse action=climate'` to the humidity alert.
- Accrue degree-hours only while in heat mode, or reset/clamp them when the mode changes, so vent-mode warmth cannot be converted into heat-night disease pressure.
