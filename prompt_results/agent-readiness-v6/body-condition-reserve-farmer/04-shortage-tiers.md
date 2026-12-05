# 66 Stage 4 — Shortage tiers (allocation, hunger/thirst, drift, production loss)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | No tier tool; tiers would surface via `get_herd_status` (absent — 01) | `foundation.ts#herdStatus:253` |
| Registration | N/A | — |
| Handler | Tick: `herdSufficiency` computes herd-level `feedSufficiency = min(1,(pasture+reserveIntake)/need)`, `waterSufficiency = min(1, reserve×availability/head/needPerTick)` (drought ×1.5 need) | `engine/livestock-tick-helpers.ts:312-345` |
| Mutation | `conditionDrift` (feed −0.25, water −0.35 scaled shortfalls) inside `updateLivestock`; production scaled once by `min(feed,water)` sufficiency in `updateLivestock:273,321-323`; freeze notice `WATER_AVAILABILITY_LOW` once/herd/day | `engine/livestock-reserves.ts#conditionDrift:138`; `engine/livestock.ts:253-323`; `livestock-tick-helpers.ts:219-231` |
| Night caller | `advanceHerdForTick→herdSufficiency→tick.updateLivestock` every phase (drift/mortality Night-gated parts inside) | `engine/livestock-tick.ts:1451-1609` |
| State | Sufficiencies are tick-local (not persisted as fields); effects persist via condition/health/productUnits/reserves | as above |
| Observation | No tier fields in standard read (BC-02). Helpers exist: `hungerTierForShare/thirstTierForShare` (ok/hungry/starving, ok/thirsty/parched at share 1 / 0.5), `allocateSequentialShares` (id-sorted sequential fill), `rollupCohortNutritionFlags`, `herdDetailNutritionStatus`, `nutritionShareAlerts` | `engine/livestock-reserves.ts:422-452,528-609,825-889` |
| Ledger/NAV | Feed consumption posting (03); production loss reduces productUnits (future collectable value), no direct ledger leg | `livestock-tick.ts:670-692` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — live herd-level path, dead per-head tier path** | below |

Live-caller audit for tier helpers (grep over `src/farmbench/**/*.ts`):
- `rollupCohortsHungerThirst` ← `rollupCohortHungerThirst` (cohorts:1937) and
  `herdDetailNutritionStatus` (reserves:845) only.
- `herdDetailNutritionStatus`, `nutritionShareAlerts`,
  `rollupCohortHungerThirst` (cohorts) have **zero callers** outside their
  definitions. `tierHeadsNutrition` only via the dead rollups.
So per-head/cohort attribution (sequential allocation fairness: early-id
animals eat first, tail starves) is implemented as pure helpers but never
executed by tick or read. The live tick instead uses herd-average
sufficiency — every head effectively shares the shortage pro-rata in
condition/production, contrary to the sequential-fill model the helpers
describe. No cohort/individual attribution reaches condition drift in the
standard path (detail tick may attribute disease/breeding per-head, but
nutrition tiers specifically are dead — prompt's "cohort/individual
attribution" sub-question answered: not for hunger/thirst).

## Gates

- **Exposed: Fail** for tiers (helpers exist, no tool/observation exposes them).
- **Reachable/Executed: Partial** — herd sufficiency executes Nightly; tier allocation never executes.
- **Effective: Partial** — drift + production loss from real shortfalls are effective at herd level.
- **Observable/recoverable: Partial** — agent learns cover days + alert strings, not worst tier/affected heads (BC-02); recovery (feed/water) is named.
- **Settled/durable: Pass** for herd-level effects.
- **Repeatable: Pass** herd-level; tier path N/A.

Finding → **66-M1 (BC-02)** covers exposure; dead-helper wiring is its fix part (b).
