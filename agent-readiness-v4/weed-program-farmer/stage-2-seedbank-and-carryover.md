# Stage 2 — Seedbank and carryover

The agent advances the weed seedbank and decays herbicide carryover, with real yield effects.

## Intended behavior

`lat.md/crops#Soil` describes seedbank growth, carryover decay and their yield/planting effects.

## What works now (source-verified)

- **WF-11 FIXED (intact):** `advanceWeedSeedbank`/`decayHerbicideCarryover` run in the nightly agronomy pass (`src/farmbench/engine/agronomy.ts:680-709`), reach quality via `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` and cause planting injury (`src/farmbench/engine/crop-completion.ts`).

## What is broken or missing now

- **WF-02 (High):** seedbank growth is still `+0.06` per escape tick when a crop grows without control (`src/farmbench/engine/soil.ts#advanceWeedSeedbank:1054`, called from `agronomy.ts:674-691`), so it saturates in ~3–4 crop-days and the mechanical window collapses.

## Exact fixes

1. Run growth Night-only or reduce to `+0.015`/phase; stage-gate escapes until emergence; add a seed-1 regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
