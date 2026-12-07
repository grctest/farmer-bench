# Stage 2 — Weather-driven mineralization

Warm, wet days should release N into the plant-available pool.

## What works

- `dailyNitrogenMineralizationKgHa` scales a base rate (0.005/day) by a temperature factor `2^((T-20)/10)` capped at 2.5 and a water factor that is zero below wilting point, linear to field capacity, then declines toward saturation (`src/farmbench/engine/soil.ts:840-888`).
- It is called every soil update from the actual post-drain temperature and water content (`src/farmbench/engine/soil.ts:590-597`), and the mineralized N moves from `activeOrganicNitrogenKgHa` into ammonium and total N (`:641-645`).
- The flux is accumulated into a persisted ledger by `postNitrogenProcessFlux` (`:646-650`, `:1099-1110`).

## What is broken or missing for an AI agent

- Mineralization is not exposed as an observation: `get_nitrogen_balance` returns denitrification today but not mineralization today, even though the function is pure and cheap (`src/farmbench/tools/registry/observability.ts:2646-2674`). The agent sees one side of the N cycle.

## What is live

Mineralization is real, temperature/water driven and mass-conserving; it is not a display constant.
