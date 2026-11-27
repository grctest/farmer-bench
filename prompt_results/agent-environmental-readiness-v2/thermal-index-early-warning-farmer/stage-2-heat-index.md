# Stage 2 — Heat index

**Question:** how is the heat danger band computed from tMax?

**Source-verified (`src/farmbench/engine/livestock-depth.ts`):**
- `:267-272` — `heatStressIndex(tempC, rhPct)` clamps RH to 0..100, converts to Fahrenheit, and computes the NWS-style `THI = tempF - 0.55×(1-RH/100)×(tempF - 58.34)`, rounded to an integer (Fahrenheit-equivalent units).
- `:275-277` — `heatStressThresholdForHumidity(rh) = heatStressIndex(HEAT_STRESS_TEMP_C, rh)` where `HEAT_STRESS_TEMP_C = 32` (documented at `lat.md/environmental-systems.md:37`).
- `:279-282` — `heatStressDanger(tMaxC, rh) = heatStressIndex(tMax,rh) >= heatStressThresholdForHumidity(rh)`, so the warning threshold moves with humidity and aligns with the tick's 32 °C health band at moderate humidity.
- Live callers: `observe-views.ts:2105-2123` (observation) and `foundation.ts:395-408` (`get_herd_status`). The live loss path uses `heatIntakeFactor`/`thermalBandsForDay` (`livestock-tick.ts:197-249`, `livestock-husbandry.ts:209-239`) on the same 32 °C onset.

**Assessment:** Live, correctly calibrated and source-verified **not** a dead helper. The index is informational; the settlement authority remains the tick's thermal health/mortality band, which the docs explicitly align (`lat.md/nutrient-herd-detail.md:53`).

**Fix (LOW):** publish `HEAT_DANGER_THI = 80` alongside the humidity-aligned threshold in the observation payload so an agent comparing a fixed 80 against a humidity-adjusted threshold understands which wins.
