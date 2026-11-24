# Stage 2 — Power

The agent reports outages, models bounded outages, burns fuel nightly and stops automation when supply fails.

## Intended behavior

`lat.md/land-water#Farm utilities` describes bounded outage modelling, nightly fuel burn and stop conditions.

## What works now (source-verified)

- **RP-02 FIXED:** `src/farmbench/engine/automation.ts:185-211` gates irrigation on `powerAvailable` with `power_unavailable` reason and a named enabling notice.
- **RP-03 FIXED:** `refuel_generator` (`src/farmbench/tools/registry/infrastructure.ts:443-445,513,521`) replenishes fuel.
- **RP-04 FIXED:** seeded outages via `src/farmbench/engine/events.ts:61,507,581`.
- **RP-09 FIXED:** `generatorUsable` requires condition > 0 (`src/farmbench/engine/power-system.ts:49-65`).
- **RP-10 FIXED (residual):** `generatorBurnForNight` is kW-derived (`power-system.ts:137-141,160`).

## What is broken or missing now

- **RP-10 residual:** nightly burn posts no priced ledger entry.
- **RP-12:** no tool ends a reported outage early; `reportGridOutage` still rejects `days:0`.

## Exact fixes

1. Post the nightly fuel cost via `fuelDeliveryCostCents`; add a `restore_grid` action with an audit notice.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
