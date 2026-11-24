# Stage 5 — Capital and NAV

Automation and sensor capital must enter NAV buckets rather than scoring as pure loss, and assets must stay serviceable.

## Intended behavior

`lat.md/finance`, `lat.md/scoring` describe NAV buckets for automation/sensor capital and upkeep categories.

## What works now (source-verified)

- **RP-13 FIXED (intact):** `src/farmbench/engine/scoring.ts` still carries automation/sensor/water-right capital buckets.
- **RP-09 FIXED:** NAV effects of a failed generator are bounded by condition gating.

## What is broken or missing now

- **RP-17 (partial):** assets now wear only when they actually worked (`src/farmbench/engine/automation.ts:94`, `src/farmbench/engine/automation-assets.ts:277-293`), and load is gated by `automationLoadKw`/backup capacity (`:313,327`); but no due-service deadline or asset-condition alert exists (`src/farmbench/engine/observe-alerts.ts:1034-1048`).

## Exact fixes

1. Publish due-service deadlines in `buildObservation`; keep serviced assets at full effect and NAV past day 100.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
