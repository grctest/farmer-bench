# Stage 6 — Heat at flowering (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.6 asks for flowering-heat yield factors that are stage-specific rather than a binary whole-stand kill.

## Current state

**Works (source-verified, runtime not re-probed).** PW-08 is FIXED: `floweringHeatYieldFactor` is imported and applied in `src/farmbench/engine/agronomy.ts:76,994`, so heat during flowering now produces a graded factor from `FLOWERING_HEAT_RULES` (`src/farmbench/engine/timing-curves.ts:435`) via `floweringHeatYieldFactor` (`:460`). `get_field_status` publishes `floweringHotDays` and `predictedFloweringDay` (`src/farmbench/tools/registry/observability.ts:224-225`), so the agent can see accumulating heat and the predicted flowering date. The hard heat kill remains reserved for extreme conditions.

**Broken/missing.** No stage-specific blocker remains. The graded factor is source-verified; runtime re-probe was not run, so its exact magnitude in a seed-1 season is unmeasured.

## Fix

None required.

## Verdict

Flowering heat is now a genuine graded, stage-specific yield factor — fully closed since v3.
