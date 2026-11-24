# Stage 3 — Grazing

Standing forage must become herd feed and manure within rest/residual limits.

## Intended behavior

`lat.md/livestock-systems.md#Housing and grazing` promises rest/residual/parasite dynamics.

## What works now (source-verified)

- **IG-1 FIXED:** `feedReserveValueCents` credited (`src/farmbench/engine/intercropping.ts:328-331`).
- **IG-2 FIXED:** `checkRotation`/`grazePaddock`/`restPaddockGrowth` used (`:215,267,289`) with parasite/residual/ceiling records (`:300-310`).
- **IG-12 FIXED (partial):** ruminant species and AU gating (`:263,287-288`).

## What is broken or missing now

- **IG-3:** `MIN_COVER_FORAGE_KG_HA = RESIDUAL_MIN_CM * 100` (`intercropping.ts:84`) uses a cm constant as kg/ha.

## Exact fixes

1. Define a dedicated kg/ha forage floor or publish a bulk-density conversion.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
