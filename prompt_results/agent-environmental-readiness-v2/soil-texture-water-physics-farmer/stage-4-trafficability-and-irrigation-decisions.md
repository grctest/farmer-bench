# Stage 4 — Trafficability and irrigation decisions

Texture must change work windows and irrigation need.

**Design intent:** `lat.md/land-water.md#Irrigation timing` and `#Water rights` define irrigation windows; `lat.md/weather.md#Work windows` defines trafficability gates.

**What works (source-verified):** `isTrafficable` (`soil.ts:630`) and `soilTrafficabilityReason` (`:462`) gate work from WFPS and freeze; `irrigationWindowAdvice` (`water-rights.ts`) publishes stage weights; texture influences ponding through `infiltrationCapacityMm` at `agronomy-field-weather.ts:326-330`; `buildObservation` exposes stress and water state.

**What is broken (source-verified, Medium):** because the soil water pool is updated with a flat 50 mm infiltration cap (F-1), texture only reaches trafficability/irrigation decisions through the pond-depth side path, not through the main water balance. The agent's texture-based irrigation reasoning therefore sees the wrong water state. **Fix:** land F-1 first, then reprice irrigation timing against the corrected pool.

**Verdict:** gates are live; texture's effect on them is understated by the infiltration bypass.
