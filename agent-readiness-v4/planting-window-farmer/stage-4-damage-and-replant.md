# Stage 4 — Damage and replant (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.4 asks for crusting emergence loss after rain, frost-kill factors and population-based replant triggers.

## Current state

**Works (source-verified, runtime not re-probed).** PW-07 is mostly FIXED: `crustingEmergenceLossFraction` and `replantTriggered` now have live callers in `src/farmbench/tools/registry/observability.ts:42,45,1186,1188` and `src/farmbench/engine/crop-zones.ts:50-58,1288,1310`, so crust/rain and population are actually evaluated rather than being pure dead code. `replant:true` resettles a failed stand and a plain re-plant returns `REPLANT_REQUIRED` with state-derived economics (PW-11). Flowering heat is graded (PW-08; stage 6).

**Broken/missing.** PW-05 (High): a `frostOverride` writes `frostRiskFlag: true` (`src/farmbench/tools/registry-work-order-planting.ts:851`) and computes `failedStandRisk` (`:817`, from `src/farmbench/engine/water-rights.ts:774-824`), but neither value has a settlement reader — overriding into a freeze has no modeled consequence beyond generic nightly frost. PW-07 residual: `replantEconomics` still recommends "abandon" on seed 1 pending external yield/price calibration.

## Fix

Draw on a dedicated frost RNG stream at settlement and create a failed stand on a rolled frost risk; gate `replant:true` on a real `replant_candidate` alert. Exact fix in `findings-and-fixes.md`.

## Verdict

Crusting and population triggers are now live; the frost override is still a free, consequence-free checkbox.
