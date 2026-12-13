# Stage 3 - Wet-ground compaction uplift

Goal: working wet soil raises compaction and drags yield.

Status: **works.**

## What works

- `compactionAfterPass` derives the wet base and the machine uplift from live water-filled
  pore space, implement weight, tyre pressure and controlled-traffic lanes
  (`src/farmbench/engine/crop-operations.ts:452`-`475`, `soil-grading.ts:97`-`123`).
- The result is persisted at real work: planting completion (`crop-completion.ts:1185`) and
  till passes (`crop-operations.ts:1826`) write `field.compaction`.
- Compaction reaches settlement through `soilGradingQualityFactor` at harvest:
  `compactionYieldFactor` floors at 0.75 and the wet uplift is added when WFPS is live
  (`soil-grading.ts:536`-`558`, `crop-completion-harvest.ts:700`).
- Deep compaction carries across the year boundary behind an absolute-day clamp
  (`soil-grading.ts:145`, `:158`) and is disclosed by `get_soil_report` through
  `DEEP_COMPACTION_ENABLING_TOOL` (`:136`).
- The agent can see the state: `compaction` and `waterFilledPoreSpace` are published per
  field (`observe-views.ts:2923`-`2932`), with a compaction alert path
  (`observe-alerts.ts#deepCompactionCarryoverAlerts`).

## What is broken or missing

- The harvest-side `soilGradingQualityFactor` calls `compactionUplift` with only saturation
  and WFPS (`soil-grading.ts:538`-`541`), so the machine-weight/tyre-pressure part of the
  wet uplift is zero there; it was already persisted at planting, which is correct, but the
  harvest factor and the machine-pass factor can differ without a label explaining which is
  which.
- No committed artifact measures the compaction yield drag against a no-traffic control;
  the persona lens prices `stoneLoad + N`, not compaction
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:817`-`822`).

## Fix

Label the harvest-side uplift as a water-state residual (or pass the persisted machine terms
once, guarded against double counting), and add a paired wet-pass versus dry-pass
counterfactual on a fixed seed.

Positive regression: compaction attribution is unambiguous and measured.

Negative regression: a dry field's compaction factor and all hashes stay unchanged.
