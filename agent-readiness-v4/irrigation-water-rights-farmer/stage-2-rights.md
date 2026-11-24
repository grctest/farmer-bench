# Stage 2 — Rights (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.2 asks for right acquisition, annual volume cap and drought/reliable-flow math.

## Current state

**Works (source-verified, runtime not re-probed).** `buy_water_right` charges cash and posts a ledger entry, and IW-05 is now FIXED: it derives `capacityLpm` from `waterSourceReliableFlowLpm` × `waterSourceDroughtAvailability` (`src/farmbench/tools/registry/water.ts:139-146`) and refuses a capacity regression when `allowCapacityRegression === false` (`:151-159`). The free implied right still defaults to `DEFAULT_WELL_FLOW_LPM = 3_000` (`src/farmbench/engine/water-rights.ts:52,128`), while a purchased catalog source is drought-adjusted rather than blindly substituted. `selectWaterSource` advice is exposed on `get_water_status` (`:66-75`).

**Broken/missing.** None blocking. The reliable-flow helpers remain advisory on the read path beyond purchase, which is the documented design.

## Fix

None required.

## Verdict

Rights acquisition is money-correct and no longer silently cuts well flow by 20×; source selection is visible.
