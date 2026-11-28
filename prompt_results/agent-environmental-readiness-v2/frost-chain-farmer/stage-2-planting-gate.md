# Stage 2 — Planting gate

**Verdict: Functional.**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects a frost-tender gate to block/condition sowing.

## Traced caller chain

`frostPlantingGate` (`water-rights.ts:902`) → `plant_field` work-order path (`registry-work-order-planting.ts:1174-1178`).

## What works (evidence)

- [source-verified] The gate conditions tender sowing and applies `frostBufferC`.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Tender lists differ across modules, so gating depends on which authority is consulted.

## How to fix

- Single-sourced tender table.
