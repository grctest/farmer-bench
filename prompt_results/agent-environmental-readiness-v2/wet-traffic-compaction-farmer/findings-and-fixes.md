# Findings and fixes — wet-traffic compaction

Verdict **READY-WITH-GAPS**: the dead-helper and divergent-reader suspicions are resolved (the persisted value is live), but the wetness response is a cliff and evidence is missing.

## F1 [Medium] No paired compaction counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the yield and cash cost of a wet pass is unmeasured against a dry-window arm; the prompt notes no lens exists.
- **Fix:** add `traffic_dry_window`/`traffic_wet_window` with a saturated opening transform, a multi-week horizon and a NAV metric; regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F2 [Medium] Wetness response is a cliff at WFPS 0.85

- **Where:** `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (`wfps > 0.85 ? +0.15`).
- **Why:** identical soils just below/above the threshold get very different compaction, and a marginal decision flips abruptly.
- **Fix:** continuous wet response (smoothstep 0.7–0.9) feeding both the flat wet base and the uplift weight terms.
- **Evidence:** source-verified.

## F3 [Medium] Compaction charged at completion, whole-field

- **Where:** `applyFieldOperationCompletion` compaction write (`crop-operations.ts:1814-1940`).
- **Why:** the soil state at completion day decides, and a zone-scoped wet pass charges the whole field.
- **Fix:** accumulate per zone/acres worked and price the pass's own progress-time soil state.
- **Evidence:** source-verified.

## F4 [Low] No freeze-thaw relief

- **Where:** `DEEP_COMPACTION_ANNUAL_PERSISTENCE` (`src/farmbench/engine/soil-grading.ts:143`).
- **Why:** a flat 0.9/year decay stands in for a modeled freeze-thaw cycle even though frozen ground is detected elsewhere.
- **Fix:** drive annual relief from winter minimum soil temperature.
- **Evidence:** source-verified.

## F5 [Low] Yield floor saturates before infiltration

- **Where:** `compactionYieldFactor` (floor 0.75 at compaction ≥ 0.417) vs. grid kernel `1 − 0.5 × compaction01`.
- **Fix:** align the curves or publish both factors side by side.
- **Evidence:** source-verified.

## F6 [Low] `compactionUplift` doc says advisory, call graph says live

- **Where:** `src/farmbench/engine/soil-grading.ts:127-129` comment vs.
  `src/farmbench/engine/crop-operations.ts:458`.
- **Fix:** correct the comment to name the live caller.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `compactionAfterPass` derives wet compaction from live WFPS, implement weight, tyre pressure and lane confinement, clamped to 0.25.
- **source-verified** the value persists on `field.compaction` and reaches `compactionYieldFactor` through `soilGradingQualityFactor`.
- **source-verified** the grid infiltration kernel reads the same persisted compaction.
- **source-verified** tillage retention and cover rooting relieve compaction, and deep ripping binds to a stamped till order.
- **source-verified** deep compaction carryover is disclosed with absolute ordinals and an enabling tool.
