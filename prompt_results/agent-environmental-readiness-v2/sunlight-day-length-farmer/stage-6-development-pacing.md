# Stage 6 — Development pacing

**Verdict: Consequential in the engine, but badly observed.**

## Design intent

`lat.md/crops.md#Crop development` expects GDD-driven stage transitions to change quality/pest/harvest timing.

## Traced caller chain

`stageForGdd` → `advanceCropStandTick` → `fieldPestQuality` → harvest settlement (`crop-completion.ts`).

## What works (evidence)

- [source-verified] Stand stage/quality mutate nightly and flow into realized quality and harvest lots.
- [source-verified] `predictedFloweringDay` is published in field status and harvest views.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Observation publishes `field.gddAccrued` (incremented even for bare fields at `agronomy.ts:941-944,1059`), not `stand.gddAccrued` (`observe-views.ts:1653`).
- [source-verified] Dead/duplicate helpers (`advanceStandDay*`, `agronomy.ts.new`) offer wrong wiring targets.

## How to fix

- Publish `standGddAccrued`/`gddFraction`; route through `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick` and remove duplicates.
