# Stage 8 — Evidence and settlement

**Question:** does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

**Source-verified assessment — not cosmetic, but the requested A/B was not executed.** No `bun` is available in this shell, so no `--seed 1` dispatcher/script run was performed; the conclusion rests on the caller chains in stages 2–7.

Observable chain with a sensor owned:

1. `buy_sensor` debits cash, appends `info.sensors` and `state.sensors`.
2. `sensorNoiseMultiplier` drops for matching kinds (`info-sensors.ts:161-174`); `scout_field_visit` passes the lower multiplier into `createScoutingRecord`, changing `observation.values`/`errorBand`.
3. `get_advice` weather/price topics fold `weatherSensorMultiplier`/`marketSensorMultiplier` into `fidelityMultiplier`, changing `value`, `errorBand` (and the paid-only forecast bands via `publishedForecast`).
4. `sensorIrrigationAdvice` folds `toSensorState`'s accuracy into `moistureNoiseMultiplier`, changing `advisedMm` exposed by the crop-expansion tool.
5. `sensorCapitalCents` adds the residual value to NAV at settlement.

**Gaps:** the generic forecast read does not narrow (stage 6), `get_sensors` does not publish the multiplier it advertises (stage 1), and the irrigation path uses a second multiplier formula (stage 5). None makes the purchase cosmetic; all reduce an agent's ability to *see* the benefit.

**Verdict:** functional with observability gaps. To complete the evidence requirement, an operator with `bun` should run the fixed-seed A/B through the public dispatcher and archive the observed `observationFidelity`, scouting `noiseMultiplier`, irrigation `advisedMm` and NAV `sensors` bucket.
