# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward proper lay-up and punish neglect, or is storage cosmetic?

Evidence class: source-verified plus committed artifact. Runtime: not re-probed.

## What works

- **The economics are real in source:** 8,500 cents once per machine-year versus temperature-scaled condition/resale loss each exposed night (`src/farmbench/engine/machinery-system.ts:2530-2545,2606-2705`), with a published exposed-vs-stored comparator.
- **A persona counterfactual is registered:** `machineLens('equipment-winter-lay-up-farmer', 'machine condition + resale', SOUND, WORN, ['stored', 'exposed'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1034-1040`), and the cold-start driver arms (`laid_up_winter` vs `exposed_summer`) exist at `:1950-2012,2045-2100`.

## What is broken or missing

1. **The persona lens is a static condition rewrite.** `machineLens` patches the first machine's `condition` and `resaleValueCents` (`SOUND = {condition: 95, resale 500,000}`, `WORN = {condition: 25, resale 150,000}`, `lifecycle-drivers-environmental.ts:771-772,544-558`) - it never stores a machine, never charges 8,500, never runs a cold night. The arms `stored`/`exposed` are labels on a NAV patch (EWL-08).
2. **The cold-start counterfactual is also static** (`coldStartDriverCounterfactual`, `:2064-2100`): a fleet transform plus `machineryConditionRepairProjection` and `computeNav`, with `horizonDays: 365` as a label. No day is simulated.
3. **No committed artifact records a season of lay-up versus neglect** (condition, storage cost, exposure loss, NAV).
4. **The lay-up decision cannot actually be made by the agent in the automatic regime**, so a profit comparison of "proper lay-up vs neglect" is not reachable through the agent surface without changing the policy (EWL-01).

## Verdict

Unmeasured. Lay-up is protective and priced in source, but no fixed-seed 365-day comparison shows that it pays, and the registered lens prices a machine patch rather than storage.

## Fixes

- Run a real 365-day comparison: same seed and opening, one arm with `skipAutoLayUp` (or no shed) and one with lay-up available, then publish condition, storage cost, exposure loss and NAV with a signed assertion.
- Replace the persona `machineLens` with a transform that sets lay-up state and shed cover, so the lens exercises the enforcement path.
- Include the price of shed capital in the comparison (the shed is the real bottleneck).
