# Findings and fixes — worker heat safety

Severity is relative to the narrow lens (live heat/PPE/certification reaching incidents, cash and capability). All items are **source-verified**; no runtime probe was executed.

## HIGH-1 — `get_safety_status` heat factor is wired to a non-existent state field

`src/farmbench/tools/registry/observe.ts#get_safety_status` (handler lines 1365-1372) reads `(state as …).weather?.tMaxC ?? 0`. `FarmState` (`src/farmbench/engine/state/types.ts`) has no `weather` key; weather is generated on demand by `src/farmbench/engine/weather.ts#dailyWeather`. The tool therefore always reports `heatFactor: 1` and feeds `workerStrainExposure` a temperature of 0, while the live Night roll at `src/farmbench/engine/labor-system.ts:935-939` uses the real `dailyWeather(seed, clock.day).tMaxC`. An agent cannot see the hazard it is being charged for.

**Fix:** change the invoke signature to `(state, _args, context)` and compute `const temperatureC = dailyWeather(context?.seed ?? 'farmbench', state.clock.day).tMaxC`, mirroring `get_weather_forecast`. Reuse the same value in `workerStrainExposure`.

## HIGH-2 — `recordSafetyIncident` books no cash loss

`src/farmbench/engine/safety.ts#recordSafetyIncident` (lines 160-183) increments `state.safety.incidents` and appends a notice only. Its single caller, `src/farmbench/tools/registry/operations.ts#binEntry` (line ~619), therefore produces no debit. Real worker-injury cash appears only in the separate comp-claim path (`src/farmbench/engine/labor-system.ts:1103-1152`) and machinery incidents (`machinery-system.ts:543`), so the safety tool is notice-only.

**Fix:** add a published `SAFETY_INCIDENT_COST_CENTS` in `safety.ts` and post it through `postLedgerEntry` (`professional_fees` debit / `cash` credit) inside `recordSafetyIncident`, bounded by available cash.

## MEDIUM-3 — ergonomic strain is uncalibrated to observability

`src/farmbench/engine/safety-system.ts#ergonomicInjuryRate` caps at 0.002 and charges `0.00008` per extra hour beyond 6. With an 8-hour shift, fatigue 0, PPE 0.75 and certification 0.75, the live rate in `labor-system.ts#rollInjury` is ≈0.00009/worker-night — effectively never fires in 365 days. The mechanic is live but cannot change a decision.

**Fix:** raise the per-hour coefficient and lower the cap so repeated long shifts produce a measurable rate; publish the per-worker `strainRate` with a `buy_ppe`/training enabling tool when it crosses a named threshold.

## MEDIUM-4 — hot-week incident is not a reliable seeded outcome

At 35 °C the heat multiplier is 1.24 (`safety-system.ts#heatInjuryFactor`) but the base rate in `rollInjury` is 0.0002, further cut by PPE (0.75) and certification (0.5): ~0.000093/worker-night for ≥8 h workers. A fixed-seed hot week therefore need not produce an incident; there is no `heat`-specific notice or work-window block (`work-windows.ts#assessWorkWindow` has no heat code).

**Fix:** add a `HEAT_WINDOW` code to `workWindowForDay`/`assessWorkWindow` with an enabling tool, and/or raise the hot-day base rate so a 32 °C+ week is deterministically observable in `get_safety_status`.

## LOW-5 — equipment-operation certification gate has no live consumer

`src/farmbench/engine/safety.ts#requiredSafetyCertification` returns `equipment_training` for `task: 'equipment_operation'`, but the only activation gates are `spray` (`registry-work-order-activation.ts:375`) and CDL haul (`task-assignments.ts#cdlGateForHaul`). `get_safety_status` publishes `requiredCertifications` with only `enablingTool: 'buy_ppe'`, offering no path to cure a missing certification.

**Fix:** add an `equipment_operation` gate in `registry-work-order-activation.ts` and list the training tool in the status `enablingTool` field.
