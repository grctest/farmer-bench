# Stage 4 — Delivery discipline

## Intended behavior

Delivery is where ration design becomes gain: sequential share allocation by id order, hunger/thirst tiers, bunk-space limits, and a seven-day acidosis window after a sudden switch. `lat.md/livestock-systems#Nutrition and growth` cites `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `rationSwitchPenalty` and `assessBunkSpace`; `lat.md/nutrient-herd-detail#Reserves and mortality` ties shortfalls to `dailyMortality`.

## What works now

- `allocateSequentialShares` (`src/farmbench/engine/livestock-reserves.ts:424-443`) fills feed and water in deterministic id order with no RNG; `tierHeadsNutrition`/`rollupCohortNutritionFlags` (`:446-505`) produce `ok`/`hungry`/`starving` and `ok`/`thirsty`/`parched` tiers. This is wired into cohort detail (`src/farmbench/engine/livestock-cohorts.ts:574`), and per-head tiers are exposed on individual/cohort observations (`src/farmbench/engine/zone-observability.ts:312-355`). The tier boundary is exact: `feedShare < 1` iff the legacy `feed shortfall` fires.
- `rationSwitchPenalty` (`src/farmbench/engine/livestock-ration.ts:324-336`, `RATION_TRANSITION_DAYS = 7`) is live in the feed handler and night tick. Probe: switching a swine herd from a four-component ration to a bare grain ration with a new `rationId` stamped `lastRationChangeDay: 2` on `feedLot`, which arms a `0.6`/day health penalty for seven nights (`src/farmbench/engine/livestock-husbandry.ts:173-188`). Passing `transitionDays: 7` on the first feed left no change stamp — transitions genuinely settle without penalty.
- `assessBunkSpace` (`src/farmbench/engine/livestock-ration.ts:607-632`) discounts intake on a curve (up to 35% for extreme crowding) and is applied to `gainMultiplier`/`yieldMultiplier` in `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:275-287`); probe: `bunkCmPerHead: 30` (the swine rule) was recorded on `feedLot` and reported as `BUNK_OK`.
- Sorting/waste at high grain inclusion is live in the feed handler (`src/farmbench/tools/livestock/registry-livestock.ts:398-412,529-535`). Probe: a bare 100% grain ration returned `sortingWastePct: 0.25, creditedKg: 75` — 25 kg tread into the floor instead of the bunk.
- Water fill records trough/flow sizing and a `qualityScore` cap (`src/farmbench/tools/livestock/registry-livestock.ts:1112-1164`), and feed stamps `lastFed` care tasks (`:494`).

## What is broken or missing now

- **RF-2/RF-3 apply to delivery:** to feed all four components the agent must repeat the hidden `components` argument on four separate calls, and `bunkCmPerHead`/`transitionDays` are not in the published schema; a native caller that simply passes `inventoryLotId` + `quantityKg` gets a single-lot feeding with no bunk or transition control (RF-2, RF-3).
- **RF-7 (PARTIAL): the sequential-share tech tree is detail-gated.** In the `standard` ruleset the night tick uses herd-average feed consumption (`feedConsumedKg / head`, `src/farmbench/engine/livestock-tick.ts:844-859`), so bunk displacement is modeled only via the recorded `bunkCmPerHead` curve; `allocateSequentialShares`/hunger tiers only materialize under cohort/individual detail (`resolveLivestockDetail`, `lat.md/livestock#Detail levels`). A `standard`-ruleset nutritionist cannot see which specific head went hungry, only the herd flag.
- The switch penalty is a fixed `0.6` health/day for the whole seven-day window regardless of how large the change was or how much transition feed was actually delivered (`src/farmbench/engine/livestock-ration.ts:324-336`); `transitionDays: 7` is all-or-nothing (feed handler `:364-371`).
- `hungerTierForShare`/`thirstTierForShare` are not exposed on the basic `HerdObservation` (`src/farmbench/engine/observe.ts:684-724`), so a standard-ruleset agent cannot triage a short herd without switching detail level.

## Exact fixes

1. Expose computed `feedShare`/`waterShare`, hunger/thirst tiers and `worstHunger`/`worstThirst` on `HerdObservation` even in `standard` ruleset, using `normalizeNeedsToTotals` + `rollupCohortsHungerThirst` (`src/farmbench/engine/livestock-reserves.ts:514-595`, `src/farmbench/engine/observe.ts:684-724`).
2. Make `transitionDays` a graded input to `rationSwitchPenalty` (scale the daily health penalty by `(7 - transitionDays)/7`) and report the remaining acidosis days in the feed result (`src/farmbench/engine/livestock-ration.ts:324-336`, `src/farmbench/tools/livestock/registry-livestock.ts:364-371,501-537`).
3. Publish bunk adequacy and intake discount in `HerdObservation` and include them in the `herd` opportunity in `src/farmbench/engine/profit-opportunities.ts`, so crowding is visible before it silently taxes gain (RF-5/RF-7).
