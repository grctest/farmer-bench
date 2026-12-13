# Stage 4 - Decision reach

`weatherSensorMultiplier` is read by real consumers: forecast confidence,
imagery noise and advice noise. It changes what the agent can decide, not only
the prompt text.

## Evidence matrix

| Attribute | Consumer | Effect | Evidence |
|---|---|---|---|
| Focus kinds | `sensorKindsForFocus('moisture')` includes `weather_station` | scouting band | source-verified `src/farmbench/engine/info-sensors.ts:205-216` |
| Forecast read | `get_forecast` | tightens every confidence interval | source-verified `src/farmbench/tools/registry/observe.ts:531-590` |
| Imagery | `order_imagery` | scales imagery noise and confidence | source-verified `src/farmbench/engine/imagery.ts:171-190` |
| Advice | `get_advice` weather topics | scales advice noise | source-verified `src/farmbench/tools/registry/info-advice.ts:543-556` |
| Scouting | `scout_field_visit` | multiplier by focus | source-verified `src/farmbench/tools/registry/field-work.ts:840-860` |
| Day prompt | `buildDayPrompt` | no sensor input | source-verified `src/farmbench/providers/prompt.ts:494` (no sensor reference) |

## Trace

Each consumer calls the same pure band helper with the info seam's sensor
records and the current date; the band enters a seeded noise draw or interval
tightener, so a station purchase measurably narrows forecast intervals, imagery
error and advice error. The day prompt itself does not read the station; reach
is through tool outputs.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass**.
- Effective: **pass** - at least one real decision input (forecast confidence,
  imagery values, advice noise) changes.
- Observable: **pass** - each read returns its confidence or noise fields.
- Durable: **pass**.
