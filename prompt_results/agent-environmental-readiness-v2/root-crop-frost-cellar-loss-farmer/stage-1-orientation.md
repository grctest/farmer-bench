# Stage 1 — Orientation

Purpose: check the agent can see exposure before a cold night. **Verdict: working**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` and `lat.md/environmental-systems.md`. [committed-artifact]

## Source verification

- `crop-quality.ts:439-445` exposure reads `storageQuality.clampCondition` and `storageLossPct`.
- `storage.ts:2371-2398` configure_root_store returns holding temp/RH/ventilation and catalog band.
- `observe.ts:400-437` surfaces root-lot quality and clamp overrun.

## What works

Clamp regime and cellar conditions are both persisted and visible; the 0 C exposure threshold is deterministic.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Storage readout exposes lot temperature/clamp/threshold; alert enabling tool is wrong (Medium). Open lens-level caveats: Medium Frost alert names a tool that cannot set clamp protection (see findings-and-fixes.md).
