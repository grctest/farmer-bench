# Stage 6: Yield effect and uniformity

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

- **Advisory vs. live water stress:** `yield.ts#waterStressFactor`
  (`src/farmbench/engine/yield.ts:94`) has no production caller - grep finds it
  only in public exports and the advisory label table
  (`src/farmbench/engine/timing-curves.ts:1168`). The live path is
  `soil.ts#waterStress` through the ET-deficit settlement
  (`yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`), documented in
  `lat.md/crops.md`.
- **Pivot uniformity:** `pivotUniformityFactor`
  (`src/farmbench/engine/water-rights.ts:907-925`): >=85% -> 1; else
  `max(0.5, 0.55+pct/200)`; `clogged = pct < 70`. It multiplies delivered depth
  in `applyIrrigateCompletion` (`water-rights.ts:1810-1815`, `:1833-1849`).
- **Pivot inspection:** `inspect_pivot` (`src/farmbench/tools/registry/field-work.ts:504-...`)
  reads `walkPivotInspection` (`water-rights.ts:928-948`) and records metered
  uniformity.
- **VRI:** `setVariableIrrigation` stores bounded 0.5-1.5 zone factors
  (`src/farmbench/engine/variable-irrigation.ts:136-165`); settlement applies
  per zone (`:100-124`).
- **Sensor advice:** `sensorIrrigationAdvice`
  (`src/farmbench/engine/sensor-irrigation.ts`) is a seeded noisy reading;
  exact moisture is never published; reached via `schedule_irrigation`.

A clogged pivot therefore (a) lowers the depth that reaches the root zone and
(b) raises water stress on the served field. The exact yield loss is a runtime
quantity and is **not re-probed**. Stage verdict: **fully functional** with the
advisory/live split verified.
