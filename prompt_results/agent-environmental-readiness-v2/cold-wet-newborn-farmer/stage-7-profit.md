# Stage 7 — Profit: does a fixed-seed year reward young-stock protection?

Purpose: decide whether neonatal protection is consequential. **Verdict: consequential in settlement, but the agent lacks accurate exposure data and several cohorts are unprotectable.**

## Design intent

`lat.md/nutrient-herd-detail.md#Body condition and hazards`:47; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- `assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` and their head-loss wiring are live (`livestock-husbandry.ts:447-548`, `livestock-tick.ts:722-747`) `[source-verified]`.
- H1 (bedding window), H2 (creep gate), M3 (poultry-only brooder), M4 (cohort fallback), M5 (notice truncation), M6 (hidden exposure) all reproduce `[source-verified]`.

## What works

Protecting newborns with dry bedding, brooders and creep zones genuinely reduces losses over a seeded season.

## What is broken or missing for an AI agent

- **H1/H2/M3/M6:** the agent can be told conditions are safe, cannot see exposure magnitude, and cannot protect ruminant or already-farrowed cohorts, so realized profit falls short of the mechanic's potential `[source-verified]`.

## How to fix

Apply the six fixes in `findings-and-fixes.md`.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
