# Stage 3 — Compaction debit

Purpose: check the debit is persistent and weight-aware. **Verdict: working with defect M1**

## Design intent

`lat.md/crops.md#Soil` (machine weight, wet-ground smear). [committed-artifact]

## Source verification

- `crop-operations.ts:134-182` `machinePhysicsForOrder` reads stamped `implementWeightKg`/`tyrePressureKpa`/`trafficLaneId` from effect or machine configure.
- `crop-operations.ts:1345-1352,1465-1492` writes `compaction`/`deepCompaction`.
- `crop-completion.ts:1024-1043` writes compaction on planting.

## Runtime probe

- `compactionUplift` static-saturation 0.4 with 12 t -> 0.04 at water 30/120/300 mm; dynamic WFPS 1.0 -> 0.14. [runtime-probed]

## What works

Compaction is a persisted shared value with a bounded model and lane relief; no second compaction model exists.

## What is broken or missing for an AI agent

Static `soil.saturation` prevents live wetness from pricing the pass (M1).

## How to fix

Use `dynamicWaterFilledPoreSpace(field.soil)` at both writers (M1).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: compactionUplift is live (crop-completion.ts:1054); static-saturation uplift (Medium) remains open.
