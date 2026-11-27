# Stage 2 — Tank warming

**Question:** does ambient heat actually reach the bulk tank through the nightly pass, and does temperature rise across the day?

**Design intent:** `lat.md/livestock.md:71` states `nextTankTempC` models passive heat leak that a working cooler must actively remove; `lat.md/weather.md#Daily weather` is the seeded-day authority.

**Source-verified chain (no runtime probe run):**
1. `src/farmbench/engine/livestock.ts:381-386` — `createLivestockSystem.run` resolves `runWx = weatherForRunDay({seed, climate, yearIndex, day})` once per tick and computes `night` from the phase.
2. `src/farmbench/engine/livestock-tick.ts:1173-1187` — `coolerForHerdWithTank` (bound machine condition + thermostat lapse) feeds `dairyTankTick({isDairy, priorTankTempC, coolerFailure, ambientC: runWx.tMaxC, coolerCapacityCPerTick})`.
3. `src/farmbench/engine/dairy-operations.ts:343-361` — `dairyTankTick` calls `nextTankTempC` then `tankDumpShare`.
4. `src/farmbench/engine/dairy-operations.ts:115-156` — `nextTankTempC`: passive gain `min(4, (ambient-current)*0.12)` applies only when ambient is supplied and the cooler has not failed; removal is `coolerCapacityCPerTick` (default `1.5`); failure adds `3 °C/tick` and zeroes removal; result clamped to `[3, ambient]`.
5. `src/farmbench/engine/dairy-operations.ts:93-107` pins `TANK_TEMP_TARGET_C=3`, `SAFE_MAX=4`, `FULL_DUMP=9`, `RISE=3`, `MAX_PASSIVE_RISE=4`.

**Observed behavior (source-derived, not probed):** at ambient 30 °C and tank 3 °C, passive gain is 3.24 °C/tick; the default 1.5 °C removal leaves a net +1.74 °C/tick, so an unserviced cooler drifts into the dump band. A `service_cooler` cap of 3.24 (`requiredCoolerCapacityCPerTick(30)=3.24`, bounded by `COOLER_MAX=5`) holds the target exactly. A cooler failure adds 3 °C/tick and disables removal, reaching the 9 °C full-dump threshold in about two ticks. The tick is the canonical livestock slot (`lat.md/simulation.md#Tick ordering`), so warming is phase-by-phase, not a one-off nightly notice.

**Assessment:** Fully wired and consequential. No dead-helper problem here — `runWx.tMaxC` is read directly at the call site. Caveat: callers that omit `ambientC` stay thermoneutral via the `TANK_TEMP_AMBIENT_C=20` fallback, but the live tick never omits it.

**Fixes:** none required for wiring; only the observation fix in F1.
