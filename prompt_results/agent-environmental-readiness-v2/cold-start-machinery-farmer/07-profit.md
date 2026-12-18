# Stage 7 — Profit

Question: does a fixed-seed year reward cold readiness and punish ignored freeze risk?

## What works

- **source-verified** the mechanics are priced end to end: cold risk raises the breakdown probability, a breakdown needs a paid repair and pauses work, cold wear lowers condition/resale and raises later repair quotes, and cold-soak writes condition and resale through `withRecomputedResale`. Winter over a season is a real cash and NAV drag.
- **source-verified** a paired cold-start lens now exists: `COLD_START_DRIVER_SPEC` / `COLD_START_LENSES` (`lifecycle-drivers-environmental.ts:1943-2012`) declares `laid_up_winter` vs `exposed_summer`, metric `nav`, horizon 365, seeds 1/2/3.
- **source-verified** `runLensCounterfactual('cold_start', seed)` (`runner/scenario-library.ts:896-936`) really runs both arms for 365 days through the dispatcher and returns NAV/cash/hashes, so a full-season comparison is technically possible.

## Gaps

- **source-verified** the synchronous cold-start row does not run a season. `evaluateColdStartDrivers` → `coldStartRow` reads `machineryConditionRepairProjection(state)` and `computeNav(state)` on the opening snapshot (`lifecycle-drivers-environmental.ts:2039-2086`). It nevertheless returns `horizonDays: 365` and `proxy: false`, because those fields are copied from the spec. `seed` is only echoed into the row and never keys a draw, so seeds 1, 2 and 3 return identical numbers.
- **source-verified** the arm transform conflates four variables at once (`coldStartFleetTransform`, `:1955-1997`): condition (`max(condition,95)` vs `min(condition,35)`), `laidUp`, `outOfService` (+2-day repair), and `winterDiesel`. The NAV delta is dominated by the artificial 60-point condition swap, so it cannot attribute anything to cold readiness.
- **source-verified** the careful arm is laid up for the whole year (`layUpThroughYearIndex: year + 1`) and the driver runs no chores or work orders, so the 365-day runner exercises only idle cold-soak and the opening repair, never a cold-start roll on worked hours.
- **source-verified** the lens is not reachable from the bulk path or the CLI: it is deliberately absent from `COUNTERFACTUAL_LENS_IDS` (`COUNTERFACTUAL_LENSES.map`), `runAllLensCounterfactuals` iterates only that list, and `COLD_START_LENSES` / `evaluateColdStartDrivers` are not exported through the public barrel. Only tests import them.
- **committed-artifact** the prompt's remaining caveat is therefore still fair for the synchronous row: the profit evidence is a 1-day condition proxy. The real 365-day runner exists but is test-only and not part of the published evidence set.

## Fix

- Delete `evaluateColdStartDrivers` or mark its rows `proxy: true, horizonDays: 1`; do not copy `365`/`proxy:false` from the spec.
- Make `runLensCounterfactual('cold_start', seed)` the evidence source: add `cold_start` to the published lens ids (or a dedicated CLI subcommand), run it on seeds 1/2/3, and publish the per-seed NAV, repair cash, downtime and condition deltas.
- Split the arm transform into single-variable arms (`winter_fuel_only`, `laid_up_only`, `low_condition_only`) and give the careful arm a spring unlay so it can actually work; otherwise the delta is a condition swap, not a cold-readiness reward.
