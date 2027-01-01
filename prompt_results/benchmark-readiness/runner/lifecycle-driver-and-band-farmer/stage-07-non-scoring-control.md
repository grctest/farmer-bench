# Stage 07 — Non-scoring control

## What the docs promise

`oracle_partial` is an explicitly non-scoring experimental control: it reuses the survivalist script and asserts no advantage gate.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` records `oracle_partial` as an experimental non-scoring control. `#runLifecycleDriver` groups it with `scripted_farm_year` and `survivalist`; without `options.oracleForecast === true` it executes the exact same scripted path. With `oracleForecast: true` it applies `oracleForecastState` and marks `DriverResult.oracleForecast = true`. There is no gate comparing `oracle_partial` to `survivalist` in either the driver file or `evaluateDriverBands`.

`DRIVER_BANDS` still contains a 0.5–3 band for `oracle_partial`, which is a guardrail only, not an advantage claim.

## Verdict

**Works as a documented control.** The implementation satisfies "no advantage gate claimed". The only discrepancy is that the band exists (consistent with docs) while the driver is still non-scoring because no scoring path reads `oracle_partial` advantage.

## Fix

No code change required. If clarity is desired, add an explicit comment/test asserting that `evaluateDriverBands` produces no `oracle_partial` advantage check.
