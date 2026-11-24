# Stage 6 — Spray interplay

Skipped sprays should avoid REI/drift/resistance; scouting must not advise spraying away releases.

## Intended behavior

`lat.md/compliance-trade.md#Application label checks` describes what a skipped spray avoids.

## What works now (source-verified)

- **BIF-03 FIXED:** `scout_field` passes a pest-specific beneficial factor into its quality computation (`src/farmbench/tools/registry/field-work.ts:526-530`).
- Broad-spectrum spray clears active beneficials (trade-off is real); standard label checks now block (`src/farmbench/tools/work-order-label-checks.ts:382` region, cross-checked in v4 `ipm-scout-farmer`).

## What is broken or missing now

- No release-expiry top-up alert; BIF-02 visibility gap.

## Exact fixes

1. Add an expiry alert naming `release_beneficials` before the window lapses.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
