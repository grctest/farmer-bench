# Stage 3 — Heavy-rain crusting

Does a post-planting heavy-rain day actually apply emergence loss and reduce emerged stand? Evidence: **[SRC]**.

- `crop-zones.ts#cropWeatherStress` computes `crustRain48hMm` (`:1433-1437`), converts run day with `janDayOfYearFromRunDay`, and sets `replantRecommended` from `replantTriggered`. The calibrated loss curve is consumed, not notice-only. [SRC]
- `agronomy.ts#createAgronomySystem` wires `cropWeatherStress` into field settlement; `crustEmergenceFactor` feeds the yield path. [SRC]
- `emergency-response.ts:132` and `observe-alerts.ts:1003,1012,1026` surface the crust event with an enabling tool. [SRC]

Finding 1 (Medium, stale morning accumulator): `agronomy.ts:1060-1062` spreads `nextFieldRainAccumulator(field, localWeather.precipMm)` only when `completedClock.phase === 'night'`. `cropWeatherStress` compensates by adding `dayRainMm` itself, but `get_replant_advice` reads `field.rainMmLast48h` (`observability.ts:2487`), which is therefore stale during morning phases. [SRC]

**Fix**: publish a derived `crustRain48hMm` from the same `cropWeatherStress` window on the observation, or advance accumulators every phase; keep all consumers on one derivation.
