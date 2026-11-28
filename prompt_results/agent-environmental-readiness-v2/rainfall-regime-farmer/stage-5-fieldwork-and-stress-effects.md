# Stage 5 — Fieldwork and stress effects

Rain-driven trafficability and crop water stress must change real daily decisions.

**Design intent:** `lat.md/weather.md#Work windows` and `#Field weather` describe trafficability gates and quarter-day soil settlement; `lat.md/crops.md#Soil` and `#Yield and harvest` describe water stress limits.

**What works (source-verified):** `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts`) divides precipitation/et0 per tick, calls `updateSoilWithFlux` (`soil.ts:495-...`) and applies runoff/drainage/ponding; `soilTrafficabilityReason` (`soil.ts:462`) and `isTrafficable` (`:630`) gate work; `workWindowGate` (`work-windows.ts`) returns a refusal code with an enabling tool; live yield stress is `etDeficitYieldFactor` (`yield.ts:293`), called from `agronomy.ts:161`.

**Caveat (source-verified):** `soil.ts#waterStress` is explicitly a legacy/advisory calculator with no production caller, consistent with `lat.md/crops.md#Yield and harvest`; it is not the settlement channel. An agent reading `legacyWaterQuality` (`agronomy.ts:1435`) should not treat it as the live stress multiplier. This is documented, not a new finding.

**Verdict:** fieldwork and stress effects are real and gated; the advisory stress field is honestly labeled.
