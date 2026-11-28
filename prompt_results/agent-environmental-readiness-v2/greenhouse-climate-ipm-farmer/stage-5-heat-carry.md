# Stage 5 — Heat carry

**Verdict: works.** Warm degree-hours reach crop quality on heat nights; forged mode/humidity arguments are ignored. **[source-verified]**

**Design intent.** `lat.md/crops.md#Crop development` expects warm degree-hours and crop quality; `lat.md/tool-catalog.md` expects the exposed actions.

**Current source trace.**
- `advanceGreenhouseNight:386` accumulates `degreeHours += max(0, inside − 10)` each night, with `inside` higher than outside in `heat` mode (351-357).
- `agronomy.ts:1174` calls `greenhouseSettlementDiseaseFactor(seed, day, field.greenhouseClimate)` when a seam exists and multiplies it into crop quality alongside infection pressure. `greenhouse-climate.ts#greenhouseSettlementDiseaseFactor:246+` adds a heat-load × degree-hours term on top of the weather-blended humidity factor, so a cold heating night is not observation-only. **[source-verified]**
- Forgery: `setGreenhouseClimate` reads only validated mode/setpoint/target RH; inside humidity and degree-hours are engine-written in `advanceGreenhouseNight`. `manage_greenhouse` is registered in `tools/registry.ts` and Night advance runs via `labor-system.ts:698`.

**Runtime probe.** Disease constants probed in stage 3; `DEGREE_HOUR_PRESSURE_SCALE = 600` read from source. **[runtime-probed]**

**What works / gaps.** Heat carry and anti-forgery verified. Gap: no published greenhouse counterfactual lens exists in `runner/lifecycle-drivers-environmental.ts`, so season-level reward for a vent/heat strategy is unproven. **[source-verified]**

**Fix (Medium).** Add a `cropLens` on crop quality/NAV with paired careful (vent + beneficials) vs humid/overheated arms.
