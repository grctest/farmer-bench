# Stage 4 - Shortage tiers

Trace sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift, and production loss from real shortfalls.

Verdict: **Partial** - allocation and drift are live, tiers are not published to the agent (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Allocation | `src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares` (`:496-548`) shares usable feed and water in proportion to per-head need, sorted by id; `allocateSequentialShares` is a deprecated alias (`:548`). |
| Tiers | `hungerTierForShare` / `thirstTierForShare` (`:435-459`) with severe-share thresholds 0.5 (`:427-433`); `tierHeadsNutrition` (`:551-560`); `rollupCohortNutritionFlags` (`:565-610`) returns worst tier, hungry/thirsty heads, shares and id attribution. |
| Cohort/individual attribution | `src/farmbench/engine/livestock-cohorts.ts#rollupCohortHungerThirst` (`:1935-1963`) rolls per-animal needs to cohorts; `byCohort` flags are produced by `rollupCohortsHungerThirst` (`livestock-reserves.ts:669-693`). |
| Live caller of tiers | Only the Night notice: `src/farmbench/engine/livestock.ts:580-610` writes `HERD_HUNGER_THIRST` with hungry/thirsty head counts. `herdDetailNutritionStatus` / `nutritionShareAlerts` (`livestock-reserves.ts:840-891`) have **no production caller** in `src/` outside tests. |
| Status disclosure | `get_herd_status` publishes reserve days, quality and simple alerts, but not worst hunger/thirst tier or affected heads (BC-02). |
| Condition drift | `conditionDrift` (`:138-190`) subtracts feed/water shortfall, thermal, disease and deficiency from a +0.02 base, bounded 1-5.
| Production loss | Feed/water sufficiency enters mortality (`dailyMortality`, `:196-270`) and condition; milk/egg/gain factors read health and condition elsewhere in the livestock tick. |

## Trace

- Night: needs per head -> proportional shares -> tiers -> flags -> notice (counts) -> condition drift -> mortality.
- Status: days remaining only.
- Attribution (`hungryIds`, `thirstyIds`, `byCohort`) is computed inside the rollup but never surfaced, so cohort/individual detail cannot tell the agent which animals starve first.

## Defect

- **BC-02 (Medium)**: the tier rollup is an engine helper with no public readout; the agent cannot see the worst tier or affected heads.
