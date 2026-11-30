# Stage 3 — Hand-off

**Verdict: Reachable, one-shot, and persisted.**

## Design intent

`lat.md/crops.md#Tillage strategy and field plans` states `useTransplantBatch` consumes a ready batch and banks a capped establishment bonus that normal planting settlement reads.

## What works

- [source-verified] `plant_transplants` creates a real planting work order with `seedUnits = batch.cells`, requires it to be active/reserved, then calls `useTransplantBatch` (`tools/registry/crop-animal-expansion.ts:786-819`).
- [source-verified] `useTransplantBatch` (`transplants.ts:206-258`) validates id/field, ready and expiry windows, and `FIELD_OCCUPIED`; it removes the batch from `extendedSystems.transplants.batches` exactly once (`:252-255`).
- [source-verified] It persists `field.transplantBonusPct = max(existing, establishmentBonusPct × 100 × factor rounded / 100)` (`:233-243`), bounded by the invariant `0..0.05` (`state/invariants-foundation.ts:97-99`).
- [source-verified] `raiseTransplants` debits cash and records the batch (`transplants.ts:121-195`).

## What is broken or missing for the agent

- [source-verified] The hand-off sets a *bonus percentage*, not a field population: population comes from `seedUnits = batch.cells` in the work order; the prompt's "set the field population from the persisted factor" is not literal (T-04, low).
- [source-verified] No unique id is required on the tool call; idempotency comes from the batch being removed, not from a caller id (not a finding for this path).

## How to fix

- Document the population-vs-bonus split in the tool description, or (if a true population factor is wanted) multiply `seedUnits` by the persisted factor at work-order creation (T-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: useTransplantBatch (:214) consumes one plug batch once; no change this pass.
