# Stage 2 - Rainfall ponding

Question: does prolonged rain actually pond fields and block work orders?

## Design intent

`lat.md/weather.md` and `lat.md/crops.md` "Soil": rain enters at infiltration capacity, excess ponds, and saturated ground blocks fieldwork. `lat.md/environmental-systems.md` "Weather, physics and reachability" says waterlogging and drowning bands are calibrated to live weather.

## What works

- `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:518`) is the single writer of rain into soil water. With `hours: 6` from `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:325`), infiltration is texture-limited (`infiltrationCapacityMm * hours`) and the excess becomes runoff.
- Ponded water is tracked: `waterFlux.pondedMm` is returned, and `pondDepthMmForField` combines runoff, infiltration and drainage gain.
- Saturation blocks work: `soilTrafficabilityReason` returns `saturated` at high WFPS or high plant-available water, and `workWindowForDay`/`assessWorkWindow` propagate a `TRAFFICABILITY` code that field work orders refuse.
- Tile blowouts are rolled during wet weather (`stormTileBlowoutProbability`, suppressed under drought) and queue a `repair_tile` order.

## What is broken or missing for an AI agent

- Ponding and trafficability are two separate models. Standing water (`pondDepthMm`) does not feed the trafficability gate, so a ponded field can still accept a work order when WFPS is just under threshold.
- There is no per-field "ponded today" alert in the default observation; the agent must inspect drainage records or work-window status.
- Prolonged-rain detection is implicit in the daily Markov weather; there is no explicit multi-day ponding counter exposed to the agent.

## How to fix

- Gate work windows on `pondDepthMm` as well as WFPS.
- Add a ponding alert with an enabling tool (`manage_work_windows` or `manage_water_ops`) to `buildObservation`.
- Expose a consecutive-wet-day counter per field.
