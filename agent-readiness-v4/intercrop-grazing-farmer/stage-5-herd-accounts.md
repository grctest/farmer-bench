# Stage 5 — Herd accounts

Feed-budget relief, reserve cover days and manure return must reflect grazing.

## Intended behavior

`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md` describe reserve and manure accounting.

## What works now (source-verified)

- Grazed forage now credits both `feedReserveKg` and `feedReserveValueCents` (`src/farmbench/engine/intercropping.ts:322-331`), so feed quality is no longer derated to 0.5. **IG-1 FIXED.**
- `herd.manureKg` is incremented from grazed biomass (`:332-333`). **IG-8 FIXED (partial).**

## What is broken or missing now

- `manureHandlingEconomics` (`src/farmbench/engine/grazing.ts:679`) still has no production caller; cover days are not published through `get_herd_status` for grazes.

## Exact fixes

1. Post a handling cost on graze; publish `usableFeedKg` and cover days from `reserveQualityReport`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
