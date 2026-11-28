# Stage 2 — Heat response

A daily maximum above 32 °C raises `heatInjuryFactor` and multiplies the worker injury rate in the Night pass. **Works, with one clock seam.** [source-verified] [runtime-probed]

- `HEAT_STRESS_TEMP_C = 32`; `heatInjuryFactor(tMaxC) = 1 + max(0, tMaxC - 32) * 0.08` — `src/farmbench/engine/safety-system.ts:69-76`.
- Live caller: the labour Night hook reads `dailyWeather(seed, clock.day)` and passes `.tMaxC` into `heatInjuryFactor`, then multiplies the rolled rate — `src/farmbench/engine/labor-system.ts:934-950` and `:218-220`. The roll only fires for `hoursWorked >= 8` and no existing injury (`labor-system.ts:193,217`).
- Runtime probe (seed `'1'`): `heatInjuryFactor(25) = 1`, `(35) = 1.24`, `(40) = 1.64`; `safetyIncidentRate(false, 0.0002, 50) = 0.0003`, certified+PPE `= 0.0001125`. [runtime-probed]
- Design intent: `lat.md/environmental-systems.md#Worker safety` and `lat.md/weather.md#Daily weather`. [committed-artifact]

Seam (F1): the hazard reads **pure** `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts:319`), not the state-derived `weatherForRunDay`/`applyClimateRegimeState` path (`:1104,1522,1586`). A persisted heat regime does not tighten the injury hazard even though other systems consume the state weather. This is a wiring gap, not a math gap.
