# Stage 3 — Stand kill

**Verdict: LIVE code, dormant on seed "1".**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects a frost event to kill tender stands through a real factor.

## Traced caller chain

`frostKillFactor` (`timing-curves.ts:242`) → `agronomy.ts:1344-1351` (buffer applied) → stand mutation.

## What works (evidence)

- [source-verified] Kill factor mutates the stand and applies the structural buffer.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] 0 frost events and no tender-condition day after day 31 on seed "1".

## How to fix

- Add a fixed-seed frost scenario/`arm_frost_event` so a cold night inside the growing window exercises kill, grade and arming.
