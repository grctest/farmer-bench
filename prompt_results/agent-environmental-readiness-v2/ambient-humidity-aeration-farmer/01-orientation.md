# Stage 1 — Orientation

Question: does the agent see grain moisture, ambient temperature, relative humidity and aeration state?

## What works

- **source-verified** `get_storage_status` reports per-lot moisture, recorded grain temperature (or a labelled provisional assumption), wet-holding hours, co-storage risk and aeration metadata persisted by `withAerationMetadata` (equilibrium target, air temperature, humidity).
- **source-verified** `get_observation` publishes the day's weather (tMin/tMax/precip/RH/solar/wind) through the weather slice, so ambient conditions are visible.
- **source-verified** `manage_storage action=aerate` is a registered action that runs `aerateGrainLot` with `storageAirForDay(input, storageWeather(state, seed))`.

## Gaps

- The current equilibrium moisture and expected post-aeration moisture are not shown before the call; the agent must compute EMC from a psychrometric approximation it does not have.
- Aeration metadata exists only after a first aeration; a fresh bin has none.

## Fix

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`: add a read-only `aeration_preview` action returning today's air temperature/RH, the resulting EMC and the projected moisture for a chosen airflow hours.
