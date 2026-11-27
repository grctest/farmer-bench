# Stage 2 — Grade formation

Check: Trace how grade is written onto a harvested or stored lot and whether the agent can read it back.

## What works
 Harvest grade is stamped once at grade formation. `src/farmbench/engine/crop-completion.ts:2230-2244` chooses the lot grade from `phiViolated ? 'sample'` then `crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? sproutGrade ?? quality.grade ?? harvestGrade(moisture, testWeight, ...)`. `harvestGrade` (`src/farmbench/engine/harvest.ts:172-190`) returns `high moisture` above the crop ceiling, `light test weight` below the floor, then `US No. 1`/`US No. 2`. The realized test weight is persisted on the lot (`crop-completion.ts:2229`, `:2179-2180`) and read back by `readGrainLotQuality` (`harvest.ts:657-683`) and `observe-views.ts:620-670`. Grade is therefore observable and sale-reachable, as described in [[lat.md/crops#Crop quality and rotation memory]].

## What is broken or missing for an AI agent
 The observed grade can diverge from the payable grade. `sell_spot` overrides the lot label to `sample` when `mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:511-518`, `:551-553`) even though the lot still carries its old grade; the observation reports `sampleGradeSuspected` (`observe-views.ts:665-666`) but the agent must connect that flag itself. `harvestGrade` consumes moisture and test weight only — protein reaches grade through the separate malting override (`crop-completion.ts:1816-1823`, `:2233`), not through `harvestGrade` (see audit 16).

## How to fix
 Publish the exact payable grade (`effectiveGradeForLot` plus the mycotoxin override) in the saleable-lot observation, not just the stored label and a risk flag.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
