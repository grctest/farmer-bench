# Findings and fixes: rain gauge

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Field sensors lower moisture-scouting noise despite the gauge's documented scope

- Where: `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` (`:222-234`): `moisture` returns `['weather_station','soil_probe','field_sensor']`.
- Why it matters: the rain gauge (kind `field_sensor`) is documented as covering pest/weed/stand scouting but not moisture or weather truth; the source lets it reduce moisture noise.
- Fix: remove `field_sensor` from the moisture focus (or split gauge and generic field sensor kinds).
- Positive regression: a rain gauge lowers pest/weed/stand noise only.
- Negative regression: moisture noise is unchanged by a rain gauge and lowered only by a probe or weather station.
