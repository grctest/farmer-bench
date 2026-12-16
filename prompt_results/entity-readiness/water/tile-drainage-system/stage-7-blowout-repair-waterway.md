# Stage 7 — Blowout, repair and waterway (tile drainage)

Verdict: **Fully functional** [source-verified].

- `tileBlowoutProbability`/`stormTileBlowoutProbability` are seeded (blowout risk from slope and cover via `blowoutProbabilityForField`); `applyTileBlowout` cuts the coefficient; `repairTileBlowout` charges 8% of install and restores; `waterwayConveyanceShare`/`waterwaySedimentLossKgHa` (cap 5,000) route excess.
- Repair is exposed as `repair_tile`; failures are visible and recoverable.
- Trace: `tile-drainage.ts`, `agronomy-field-weather.ts#blowoutProbabilityForField`, `tools/registry/infrastructure.ts`.
