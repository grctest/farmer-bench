# Stage 4 — Relief

Purpose: check relief must be earned and is bound to work orders. **Verdict: working**

## Design intent

`lat.md/crops.md#Tillage strategy and field plans`. [committed-artifact]

## Source verification

- `crop-operations.ts:1409-1467` `compactionRetention` and `depthFactor`; `:1451-1462` deepRelief -> `deepCompaction`, `rootingDepthCm`.
- `soil-grading.ts:448-455` rootingFactor uses persisted `deepCompaction`/`rootingDepthCm`.
- `agronomy.ts` freeze-thaw / rooting channels contribute to relief.

## What works

A deep ripping pass binds to a real work order and measurably improves the subsoil factor; shallow passes retain more compaction on worn implements.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified]

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: tillage/freeze-thaw/rooting relief binds to real work orders; no change this pass.
