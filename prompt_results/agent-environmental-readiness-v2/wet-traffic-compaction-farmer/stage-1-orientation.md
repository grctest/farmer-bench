# Stage 1 — Orientation

Purpose: check the agent sees compaction before committing a pass. **Verdict: working**

## Design intent

`lat.md/crops.md#Soil` and `#Tillage strategy and field plans`. [committed-artifact]

## Source verification

- `observe-views.ts:1415-1422` exposes compaction, deepCompaction and rootingDepthCm; `:1381-1382` trafficable and soilWaterMm; `:1518` waterFilledPoreSpace.
- `registry/observability.ts:523-570` get_field_status adds trafficability and trafficabilityReason.

## What works

The persisted value used by the yield factor is the same value shown to the agent.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: get_field_status exposes compaction, moisture and trafficability via observe-views.
