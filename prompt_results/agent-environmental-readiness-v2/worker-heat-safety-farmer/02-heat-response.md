# Stage 2 — Heat response

**Question:** does a live daily maximum above 32 °C raise `heatInjuryFactor` and feed `safetyIncidentRate`?

**Source-verified — yes, in the Night injury roll.** The chain is:

1. `src/farmbench/engine/weather.ts#dailyWeather` generates seeded `tMaxC` for the run day.
2. `src/farmbench/engine/labor-system.ts:934-939` calls `dailyWeather(seed, clock.day)` only on the Night pass and computes `heatFactor = heatInjuryFactor(nightWeather.tMaxC)`.
3. `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (lines 73-76) returns `1 + max(0, tMaxC - HEAT_STRESS_TEMP_C) * 0.08` with `HEAT_STRESS_TEMP_C = 32` — so 35 °C gives 1.24, 40 °C gives 1.64.
4. `heatFactor` is passed into `labor-system.ts#rollInjury` (line 191 default `1`) and multiplies the rate at line 219-220: `safetyIncidentRate(certified, 0.0002, fatigue, ppeFactor) * heatFactor`.
5. A successful draw records a `WorkerInjuryState` (`kind` includes `heat_stress`), emits a `WORKER_INJURY` notice and feeds comp-claim settlement at `labor-system.ts:1103-1152`.

**Important bounds:** the roll short-circuits when `hoursWorked < 6` or the worker is already injured (`rollInjury` line 193), and the second hazard branch requires `hoursWorked >= 8`. PPE (`ppeHazardFactor`, 0.75 with stock) and certification (`safety.ts#certifiedRateMultiplier`, 0.5) both divide the rate before heat multiplies it. With fatigue 0, PPE 0.75 and certification, a 35 °C night gives roughly `0.0002 × 0.5 × 0.75 × 1.24 ≈ 0.000093` per worker-night — roughly a 3% chance across a 365-day season for one continuously hot, fully mitigated worker. Heat is therefore a real multiplier, but not a guaranteed per-week incident.

**Observation seam:** the public `get_safety_status` heat field is disconnected (stage 1), so an agent cannot *see* the multiplier that drives its losses. Work windows (`lat.md/weather.md#Work windows`, `work-windows.ts#assessWorkWindow`) gate smoke/lightning/trafficability but do **not** gate outdoor work on heat — heat only changes the injury rate.

**Verdict:** functional in simulation, unobservable at the tool surface. **Fix:** wire live `dailyWeather` into `get_safety_status` and, if the design intends a hard hot-day work ban, add a heat code to `workWindowForDay`/`assessWorkWindow` rather than only the probabilistic injury multiplier.
