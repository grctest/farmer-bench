# Stage 2 — Rainfall ponding

**Verdict: FUNCTIONAL for tiled fields; observation proxy for undrained fields.**

- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272` runs `soil.ts#updateSoilWithFlux`; its `waterFlux.pondedMm` (`:555-558`) comes from `pondingMmFromRunoff` (`soil.ts:382-393`) using quarter-day precipitation (`:252`) and texture drainage.
- With a drainage record, surface pond depth is `src/farmbench/engine/tile-drainage.ts#pondDepthMmForField` (`:261-272`) applied at `agronomy-field-weather.ts:318-334` and persisted on `field.drainage.pondDepthMm`; it feeds wet-spot ponding days (`:319-341`).
- `agronomy.ts:966-970` makes an active flood event set `trafficable = false` regardless of soil state, so prolonged rain blocks work orders.
- **Finding (source-verified):** when there is no drainage record, `buildObservation` computes `pondDepthMm` from `max(0, WFPS − WATERLOGGING_ONSET_WFPS) × saturationWaterMm` (`observe-views.ts:1753-1760`) — a static proxy, not the `pondingMm` flux actually computed by settlement. The agent's pond readout can disagree with the simulation on undrained ground.
- The calibrated `major_flood` band (`calibrated-weather.ts#CALIBRATED_EXTREMES:295-304`: >48 h inundation, 10-15 yr return, zeroTrafficabilityDays 14-21) is defined but not applied by the flood event settlement path; `events-breadth.ts#EVENT_MAGNITUDES.flood` (`:26`) supplies the live magnitude instead.

Design intent: `lat.md/weather.md#Per-field weather and soil settlement`; `lat.md/environmental-systems.md#Environmental readiness integration`.
