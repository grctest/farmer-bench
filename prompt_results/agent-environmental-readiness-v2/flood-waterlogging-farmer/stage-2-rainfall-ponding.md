# Stage 2 — Rainfall ponding

Prolonged rain must actually pond fields and block work orders.

**Design intent:** `lat.md/weather.md#Per-field weather and soil settlement` and `lat.md/land-water.md#Drainage` describe ponding from quarter-day rain; `lat.md/weather.md#Work windows` gates field work.

**What works (source-verified):** `settleFieldWeatherAndSoil` computes `pondDepthMm` from `pondDepthMmForField` or directly from `soilWeatherFlux.waterFlux.pondedMm` (`agronomy-field-weather.ts:318-334`); `pondingMmFromRunoff` (`soil.ts:382`) and `waterFilledPoreSpace` drive the state. Drown conditions are checked at `agronomy.ts:1361` against `DROWN_POND_MM`; trafficability gates work orders through `isTrafficable` (`soil.ts:630`) and `workWindowGate`.

**What is broken (source-verified, Medium-High):** `CALIBRATED_EXTREMES` defines a `major_flood` band with 10-15 year return and 14-21 zero-trafficability days (`calibrated-weather.ts:283-304`), but no production caller applies it. Live flood severity comes from `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`) and `INCIDENT_PLAYBOOKS.flood`; `extremeSeverityMidpoint` is used only for pollination (`tools/registry/events.ts:135`). Flood duration is therefore not driven by the calibrated band (F-2).

**Verdict:** ponding and blockage are real; the calibrated major-flood band is cosmetic.
