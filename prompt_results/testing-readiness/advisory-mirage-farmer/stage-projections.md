# Stage: projections

Design intent: `lat.md/v6-remediation.md#Evidence and counterfactual lanes` marks proxy lanes as non-NAV evidence. The prompt asks that `survivorsAfterDays` and genetics helpers do not change inventory or cash.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_genetics` status returns mating recommendations and herd projections (`src/farmbench/tools/livestock/registry-livestock-depth.ts:926-980`). |
| Reachable | Yes | read-only status tool. |
| Executed | Yes | `cohortSurvivorProjection` and `projectHerdStructure` run inside status reads. |
| Effective | Advisory | all return plain records; none takes or returns `FarmState`. |
| Observable/recoverable | Yes | `cohortSurvivorProjection` returns `advisoryOnly: true` (`src/farmbench/engine/calibrated-livestock.ts:175-190`). |
| Settled/durable | N/A | nothing is persisted. |
| Repeatable/economical | Yes | pure functions of their arguments. |

## Per-stage trace

- **Survivors:** `survivorsAfterDays(species, head, days)` = `head * (1 - dailyMortalityRate)^days` (`src/farmbench/engine/calibrated-livestock.ts:163-172`); its only caller is `cohortSurvivorProjection` (`:185`), which labels the result advisory.
- **Herd projection:** `projectHerdStructure` projects age cohorts and returns snapshots (`src/farmbench/engine/livestock-genetics.ts:390-440`); called by the genetics status projection (`:694`).
- **Mating selection:** `selectMatings` ranks pairs from supplied candidates and a goal (`:298-360`); called by `matingRecommendations` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:999-1027`) inside `get_genetics` (`:956`).
- **Mutation check:** none of the three receives `FarmState` or performs state writes; caller EPDs are discarded in favour of catalog reference animals (`registry-livestock-depth.ts:1029-1040`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`, `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`, `#selectMatings`.
- **Evidence class:** source-verified.

## Notes

Seeding projections cannot change inventory or cash: there is no state argument to mutate and no settlement caller. Successful outcome.
