# Stage 3 - Wet-ground compaction uplift

Question: does working wet soil raise compaction and drag yield?

## Design intent

`lat.md/enterprise-economics.md`: `compactionUplift` is capped at 0.25, activates above 0.85 water-filled pore space, halves under a controlled-traffic lane, and `compactionYieldFactor` floors at 0.75.

## What works

- `compactionUplift` (`src/farmbench/engine/soil-grading.ts:97`) raises uplift when wet (WFPS > 0.85), scales with implement weight and tyre pressure, and halves on a traffic lane.
- It is applied at planting completion (`src/farmbench/engine/crop-completion.ts:1187`) and on field operations (`src/farmbench/engine/crop-operations.ts:1715`), persisting into the field compaction value. Note: the zoned planting path never applies it (`crop-zones.ts:466-547`) - see NEW-02 in [findings-and-fixes.md](findings-and-fixes.md).
- At harvest, `soilGradingQualityFactor` (`soil-grading.ts:533`) adds a wet uplift and applies `compactionYieldFactor` (floor 0.75) to the lot.
- Deep compaction carries across the year boundary through `deepCompactionCarryover` and is surfaced with an enabling tool.

## What is broken or missing for an AI agent

- The agent sees compaction and water-filled pore space (`src/farmbench/engine/observe-views.ts:2020-2022, 2126-2127`) but not the projected uplift before committing a pass; `compactionUplift` is a projection and is explicitly not read directly by settlement.
- The advisory projection and the persisted carryover use distinct ids, which is correct but easy to confuse in a readout.

## How to fix

- Publish a pre-pass "wet-work risk" (WFPS, projected uplift, and the traffic-lane mitigation) in the field status with the enabling tool.
