# Stage 5 — Heat carry

**Verdict: Works.** Warm degree-hours reach crop quality on heat nights; forged mode/humidity arguments are ignored.

**Design intent.** `lat.md/crops.md#Crop development` expects warm degree-hours and crop quality; `lat.md/tool-catalog.md` expects the exposed actions.

**Source-verified trace (S).**
- `advanceGreenhouseNight:386` accumulates `degreeHours += max(0, inside − 10)` each night, with `inside` higher than outside in `heat` mode (`:351-357`).
- `engine/agronomy.ts:1172-1178` calls `greenhouseSettlementDiseaseFactor(seed, day, field.greenhouseClimate)` when a field has a climate seam and multiplies it into crop-quality calculation (alongside infection pressure). `#greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:246-270`) adds `min(1,heatLoad) × min(1,degreeHours/600) × 0.25` on top of the weather-blended humidity factor — so a cold heating night is not observation-only.
- Forgery: `setGreenhouseClimate` reads only validated `mode`/`setpointC`/`targetHumidityPct` from arguments (`:157-182`); inside `humidityPct` and `degreeHours` are engine-written in `advanceGreenhouseNight`. No caller-supplied humidity or degree-hour value enters settlement.
- Live tool wiring: `manage_greenhouse` registered in `tools/registry.ts:129`; Night advance via `labor-system.ts:698`.

**Runtime probe (R).** Disease factor constants probed in stage 3; degree-hour scale `DEGREE_HOUR_PRESSURE_SCALE = 600` read from source.

**What works / gaps.** Heat carry and anti-forgery both verified. Gap: there is no published greenhouse counterfactual lens in `runner/lifecycle-drivers-environmental.ts` (neither the 120 lenses nor the 14 v6 specs), so the season-level profitability of a vent/heat strategy is unproven.

**Fix.** Add a `cropLens` for greenhouse climate/quality with paired careful (vent + beneficials) vs humid/overheated arms (Medium: `runner/lifecycle-drivers-environmental.ts`).
