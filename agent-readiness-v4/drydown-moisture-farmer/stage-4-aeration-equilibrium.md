# Stage 4 — Aeration and equilibrium

Equilibrium moisture tracking, humidity-resolved aeration and safe-storage thresholds must be live.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes aeration to equilibrium moisture; `src/farmbench/engine/drying.ts` and `harvest-moisture.ts` implement EMC and humidity resolution.

## What works now (source-verified)

- **D-03 partial fix:** `manage_storage` now accepts an `aerate` action (`src/farmbench/tools/registry/storage.ts:628,814`) implemented via `aerateGrainLot` with `airTemperatureC`, `relativeHumidityPct` from `storageWeather`, airflow hours and fan cost. `aerationEquilibriumMoisturePct` is wired at `src/farmbench/engine/drying.ts:658`.

## What is broken or missing now

- **D-03 residual:** no `get_storage_status`/`get_moisture_status` read tool is registered (grep-verified), so the agent cannot see a lot's current EMC or aeration result through a dedicated tool. `prep_bin`'s spoilage benefit remains gated to `realism_v1` (`src/farmbench/engine/market-system.ts`), so it is inert on the default seed-1 run.

## Exact fixes

1. Add a read-only storage-status tool exposing lot moisture, EMC and aeration metadata.
2. Make `prep_bin` return an explicit standard-ruleset no-benefit note (or apply the benefit on standard runs).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
