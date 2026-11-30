# Stage 2 — Class yield ceiling on the crop plan

The class cap must apply to real settled yields, not just documentation.

## What works
`applyCropWorkOrderCompletion` computes `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` (`src/farmbench/engine/crop-completion.ts:690`) and feeds it into harvest yield (`:889,970`). `soilGradingQualityFactor` multiplies the ceiling with compaction, stone and lime factors (`soil-grading.ts:437-462`). A runtime probe confirmed the field observation publishes `stoneCeiling`/`stoneBruiseRiskPct`; the multiplier itself is settled rather than cosmetic.

## What is broken or missing for an agent
No tool previews the class ceiling on a proposed crop plan; the agent discovers it only after harvest. Observation provenance is the gap in Stage 1.

## Fix
Publish the class multiplier in `get_field_status` so the crop plan can be chosen against a known ceiling.

## Evidence
[S] source-verified; design basis `lat.md/enterprise-economics#Varieties and soil grading`.

## Renewal (current source)

Stage is fully functional: `soilClassYieldMultiplier` (`soil-grading.ts:79`) is applied through `crop-completion.ts:690,889,970` and `soilGradingQualityFactor` (`:437-462`), and the multiplier is now visible in `get_field_status` (`observe-views.ts:1573`). No current-source finding remains.
