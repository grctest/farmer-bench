# Stage 4 — Precision water (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.4 asks for per-zone VRI multipliers, fertigation pairs and sensor-driven advice versus hidden moisture.

## Current state

**Works (source-verified, runtime not re-probed).** IW-04 is FIXED: `settleVariableIrrigation` and `withIrrigationSettlement` are called in `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:18-20,1000,1074`), writing `field.vriSettlement` (read at `src/farmbench/engine/crop-zones.ts:1031`) instead of only an acreage-weighted mean. IW-07 is FIXED: `get_management_zones` unions realism zones and precision `managementZones` via `describeManagementZoneSeam` (`src/farmbench/tools/registry/advanced-systems.ts:1629`, `src/farmbench/engine/crop-zones.ts:1057,1095-1101`). VRI zones created by `soil_test precision_grid` are therefore visible. IW-08 is FIXED: `schedule_fertigation` returns the original state on fertilizer failure with `NEEDS_INPUT_DELIVERY` (`src/farmbench/tools/registry/crop-animal-expansion.ts:306-319`).

**Broken/missing.** No precision-water blocker remains. The v3 per-zone settlement dead-code finding is fully closed.

## Fix

None required.

## Verdict

Precision water is now genuinely per-zone: VRI settles, zones are readable, and fertigation is atomic.
