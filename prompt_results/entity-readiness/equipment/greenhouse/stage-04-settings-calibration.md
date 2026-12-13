# Stage 4 - Settings and calibration

Verdict: **Fully functional** (source-verified). G2-02 noted.

## Claim under test

Setpoints are the core control: temperature, humidity, ventilation, irrigation and lighting/energy. `setGreenhouseClimate` writes to `field.greenhouseClimate`, and the stored values (not a caller label) drive `advanceGreenhouseNight` and `greenhouseDiseaseFactor`. Out-of-range or missing setpoints fail safely; the agent can observe settings and their cost; a caller cannot declare a perfect climate while paying nothing for energy.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Persisted setpoints | `setGreenhouseClimate` 167-213 writes `mode`, `setpointC`, `targetHumidityPct` through `withClimate` | source-verified |
| Bounds | mode vent/heat/closed; setpoint 2-40 C; humidity 30-95; invalid -> `VALIDATION_ERROR` with no write | source-verified |
| Night reads stored values | `advanceGreenhouseNight` 390-497 reads `climate.mode`, `setpointC`, `targetHumidityPct` | source-verified |
| Disease reads stored values | `greenhouseDiseaseFactor` from persisted `humidityPct` plus engine-derived weather blend | source-verified |
| Energy paid | `CLIMATE_ENERGY_CENTS` by mode (vent 400, heat 2,400, closed 800) x weather factor, posted `utilities`/`cash` at Night (330-390) | source-verified |
| No free perfect climate | A high heat setpoint raises the energy factor up to 2x; a vent mode in cold weather also costs; cash shortfall skips the posting but not the climate physics | source-verified |
| Observability | `manage_greenhouse status` 200-285 publishes mode, setpoint, humidity, target, degreeHours, diseaseFactor, nextTool | source-verified |

## Notes

- There is no irrigation, lighting or CO2 setpoint (G2-03).
- Humidity is a target that drifts toward, not a directly set value; the caller cannot write `humidityPct`.
- The status disease factor is the published day factor, not the settlement factor (G2-02).
