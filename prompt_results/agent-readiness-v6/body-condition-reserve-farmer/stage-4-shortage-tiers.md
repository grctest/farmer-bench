# Stage 4 — Shortage tiers

Trace sequential allocation, hunger/thirst tiers, cohort/individual attribution,
condition drift and production loss from real shortfalls.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `herdRationStatus` in `get_herd_status` (`foundation.ts:427`) |
| Reachable | Pass (source) | Night tick allocates shares |
| Executed | Pass (source) | `allocateProportionalShares` (`livestock-reserves.ts:548` alias), `tierHeadsNutrition` (551) |
| Effective | Pass (source) | `conditionDrift` (`livestock-reserves.ts:138`) from real shortfall |
| Observable/recoverable | **Fail** | `herdDetailNutritionStatus`/`nutritionShareAlerts` have no callers |
| Settled/durable | Pass (source) | Drift persists on herd condition |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** `get_herd_status` → `herdRationStatus`
  (`livestock-ration.ts:1534`).
- **Handler.** `evaluateRation` + `reserveQualityReport` → completeness and cover
  days; per-head shares via `allocateProportionalShares`
  (`livestock-reserves.ts:534-542`); tiers via `hungerTierForShare` (435) /
  `thirstTierForShare` (445).
- **Engine mutation.** `conditionDrift` and production loss in the Night tick.
- **Scheduler/Night caller.** `advanceHerdForTick` → `settleMortality`.
- **Persisted state/invariants.** Herd condition, health, reserves.
- **Observation/alert.** Worst-tier alerts exist only in the uncalled
  `nutritionShareAlerts` (`livestock-reserves.ts:867`).
- **Ledger/NAV.** Production loss reduces output/NAV growth.
- **Source symbols.** `rollupCohortNutritionFlags` (566),
  `herdDetailNutritionStatus` (840), `nutritionShareAlerts` (867).
- **Evidence class.** source-verified.

## Finding

**BC-02 (Medium, still open).** In standard detail the agent-facing
`herdRationStatus` exposes only `rationComplete`, `completeness`,
`feedDaysRemaining`, `waterDaysRemaining` and `gainPerKgFeed`
(`livestock-ration.ts:1553-1564`). The functions that compute the worst hunger/
thirst tier and affected/ hungry/ thirsty head counts
(`herdDetailNutritionStatus`, `livestock-reserves.ts:840`) and turn them into
alerts (`nutritionShareAlerts`, 867) have **no callers anywhere in
`src/farmbench`** (grep returned only their definitions). The agent therefore
sees cover days but not which tier is biting or how many head are affected.
Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md#bc-02).
