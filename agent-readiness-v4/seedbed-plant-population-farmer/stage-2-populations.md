# Stage 2 — Populations

Per-acre seeding rates and seed-cost math must be visible and validated before booking.

## Intended behavior

`lat.md/machinery-labor.md#Inputs and upkeep` describes seed populations and orders.

## What works now (source-verified)

- `seedRateSeedsPerAcre`, `seedPopulationForCrop`, `SEED_POPULATION_BANDS` (`src/farmbench/catalog/seed-populations.ts:98,186,207`).
- **SB-07 FIXED (partial):** `seedPopulationBandFor` validated at order time (`src/farmbench/tools/registry-work-order-planting.ts:445-446`), with a `population_out_of_band` warning at `:454`.

## What is broken or missing now

- **SB-04:** the band is never shown to the agent; there is no `get_seed_population_guide`.

## Exact fixes

1. Expose rate, band and conversion source through a read-only tool; include the band in the out-of-band warning text.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
