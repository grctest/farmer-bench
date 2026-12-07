# Stage 4 — Decision reach

The station's multiplier changes real reads, not just prompt text: forecast intervals, paid weather
advice fidelity, imagery noise and moisture scouting all consume it.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Forecast read | `observe.ts:536-539` → `tightenForecastInterval` (`observe.ts:557+`) | source-verified |
| Advice read | `info-advice.ts:543-564` (weather topic uses weather multiplier, price topic uses market multiplier) | source-verified |
| Imagery read | `imagery.ts:171-176` (`profile.baseNoise * (1 + cloudRisk) * sensorMultiplier`) | source-verified |
| Moisture scouting focus | `sensorKindsForFocus` `info-sensors.ts:205-216` (`moisture` includes `weather_station`) | source-verified |
| Scouting consumer | `scoutingSensorMultiplier` `219-231`, called `field-work.ts:826-842` | source-verified |
| Irrigation advice | `moistureNoiseMultiplier` `sensor-irrigation.ts:162-193` (accepts `weather_station`) | source-verified |

## Trace

- Public action: `get_weather`, `get_advice`, order imagery, `scout`/field advice, `schedule_irrigation`.
- Handler: each read passes `info.sensors` (InstalledSensor) or `state.sensors` (SensorState).
- Engine mutation: read-only for the station; downstream actions may spend cash.
- Scheduler/Night: none for the read.
- Persisted: `info.sensors`/`state.sensors`.
- Observation/alert: confidence/error bands tighten.
- Ledger/NAV: no direct ledger; downstream decisions.
- Evidence: source-verified.

## Verdict

**Fully functional** for decision reach. One caveat belongs to stage 2: if the station was bought
with a `field_id`, the farm-wide weather reads above stop seeing it (WST-10).
