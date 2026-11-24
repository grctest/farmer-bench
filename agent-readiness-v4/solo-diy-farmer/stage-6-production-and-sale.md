# Stage 6 — Production and sale (v4)

## Intended behavior

`prompts/04-solo-diy-farmer.md` §3.6 requires the no-hire path to reach a sellable lot and cash, with actionable rejections.

## Current state

**Works (source-verified, runtime not re-probed).** `plant_field` binds `W-owner` and a machine into an active work order; frost/soil gates fire impartially without hired hands. `ELEVATOR_REJECTED` now carries `enablingTool: 'manage_storage'`, `action: 'dry_batch'` and `targetMoisturePct` (`src/farmbench/tools/registry/markets.ts`, S9 fixed). The shipped `scripted_farm_year` driver dries, retries and hauls its wet grain (`src/farmbench/runner/scripted.ts`), so crop lots settle (S10 fixed). `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` pays settled lot value; per-species product units and caller-trusted price removal hold.

**Broken/missing.** No solo-specific production/sale defect remains. The general harvest-moisture guidance gap (`lat.md/crops.md`, `src/farmbench/engine/harvest-moisture.ts`) affects all personas but is not a no-hire blocker.

## Fix

None required for this persona; preserve S9/S10 regressions.

## Verdict

Solo production and sale are functional and correctly settled.
