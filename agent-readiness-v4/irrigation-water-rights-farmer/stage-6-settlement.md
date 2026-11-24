# Stage 6 — Settlement (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.6 asks for ET-deficit yield factors, waterlogging/drainage interaction and pumping energy postings.

## Current state

**Works (source-verified, runtime not re-probed).** IW-03 is FIXED: `etDeficitYieldFactor` is imported at `src/farmbench/engine/agronomy.ts:92` and folded into water quality at `:110-130`, with `WATER_STRESS_KY`/`kyForCropStage` from `src/farmbench/engine/yield.ts:118-205` and a `1 - waterStress(soil)` fallback when ET inputs are missing. Per-zone VRI settlement (IW-04) writes real `vriSettlement` state (`src/farmbench/engine/water-rights.ts:1000,1074`). Tile drainage/waterlogging settlement, irrigation events and utilities/cash electricity postings are live (v3-verified paths; `src/farmbench/engine/agronomy-field-weather.ts:178-195` for burst outcomes).

**Broken/missing.** No settlement defect remains. IW-09 residual (validity evidence) is a measurement gap, not a settlement bug.

## Fix

None required for mechanics.

## Verdict

ET-deficit and per-zone water settlement are now genuine production inputs, not dead helpers.
