# Stage 3 — Lay response

**Question:** does `layerLayMultiplier` change the daily egg count from the persisted light hours and molt state?

**Answer:** Yes for light, shell and age: the multiplier is live in the nightly accrual. Molt suppresses output, but by **replacing** the multiplier with a flat `0.15` rather than multiplying it, so the lens phrase "suppressing it further" fails at short day lengths.

## What works (source-verified)

- `src/farmbench/engine/poultry.ts#layerLayMultiplier` (`:642–662`):
  - returns `0` when `batch.phase !== 'laying'`;
  - `lightFactor = clamp((light − 10) / (STIMULATORY_LIGHT_HOURS − 10), 0, 1)` with `light = batch.photoperiodHours ?? 12` — 8–10 h → 0, 12 h → 0.5, 14 h and above → 1;
  - `shellFactor = clamp(shellQualityPct/100, 0, 1)`;
  - `age = layerAgeFactor(batch, clock)` (`:669–689`): 0 before the 126-day rearing age, ramp `0.85 + matureDays/1000` to day 150, then taper to a 0.6 floor;
  - returns the product rounded to millesimals.
- The multiplier is **not advisory**. `src/farmbench/engine/poultry.ts#layerProductionFactor` (`:692–720`) weights each laying batch by `birdCount`, caps `layingHead` at `herd.head`, and calls `layerLayMultiplier(batch, clock)`.
- `src/farmbench/engine/livestock-tick-helpers.ts#resolve...` (`:369–372`) computes `layerCycle = layerProductionFactor(herd, clock)` for any layer herd with a `poultryCycle`. `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (`:566–575`) multiplies the catalog `daily_product_units_per_head` (0.85 for layers, `catalog/data/animals/animals.json:15`) by `yieldMultiplier`, wildlife, `layingHead/headAfterFox`, and `layerCycle.multiplier`, divided across the four phases. `src/farmbench/engine/livestock-tick.ts#tick` (`:1589–1612`) passes that into `updateLivestock`, which accrues `productUnits`.
- Therefore a 14 h flock accrues ≈0.85 eggs/head/day (before feed/health/heat), a 12 h flock ≈0.425, and an 8–10 h flock 0, on the same seed and head count — a real, monotone revenue difference at the accrual layer. This is a static derivation; **runtime was not re-probed**.
- Feed, water, health and heat reach quantity through `src/farmbench/engine/livestock-tick.ts#tick`'s `herdDiscipline` → `effectiveYieldMultiplier` (`:855–919`), which is a separate multiplier from `layerCycle.multiplier`.

## Gaps

- **Molt replaces the light factor.** `poultry.ts#layerProductionFactor:714` uses `batch.moltDay !== undefined ? 0.15 : layerLayMultiplier(batch, clock)`. A molting flock at 8–10 h (lightFactor 0, raw multiplier 0) therefore produces at **0.15**, *more* than an unmolted short-day flock. It also drops the shell and age factors while molting. The correct composition for this lens is `layerLayMultiplier(batch, clock) * MOLT_FACTOR`.
- Molt is still binary: 0.15 throughout the 45-day recovery, then a snap back to the full multiplier plus a +4 shell point (`advanceLayerProgramNight:857–865`). No persistency curve.
- The response is linear from 10 h to 14 h and flat above; no diminishing-return or over-long-day decline.
- `manage_poultry status` calls `layerLayMultiplier(batch)` without a clock (`:265`), so its `layMultiplier` ignores age while `get_observation`'s does not (see stage 1).
- The 8 h tool floor is below the 10 h productive floor, so settings 8–10 h are indistinguishable in output but distinguishable in cost once lighting is priced.

## Fix

- `src/farmbench/engine/poultry.ts#layerProductionFactor` (`:710–718`): replace the ternary with `layerLayMultiplier(batch, clock) * MOLT_PRODUCTION_FACTOR` (publish the constant, e.g. `0.15`), preserving the `phase !== 'laying' → 0` gate inside `layerLayMultiplier`.
- Replace the flat molt factor with a bounded recover-by-day curve shared with `advanceLayerProgramNight` and publish it as `moltFactor` in `eggLay`.
- Pass `state.clock` into the status multiplier and publish the three subfactors so the agent can explain a low rate.
- Optionally add a mild over-14 h/16 h penalty to make the 18 h bound economically non-neutral.

## Evidence

source-verified; committed artifact for the 0.85 baseline (`catalog/data/animals/animals.json`). No runtime probe.
