# Stage: projections

Design intent: `survivorsAfterDays` and the genetics helpers must not change inventory or cash.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | herd status and genetics status tools. |
| Reachable | Yes | read actions. |
| Executed | Yes | `survivorsAfterDays` via `cohortSurvivorProjection` (`src/farmbench/engine/calibrated-livestock.ts:175-192`). |
| Effective | Yes (inert) | returns numbers only; `advisoryOnly: true`. |
| Observable/recoverable | Yes | explicit `advisoryOnly` flag. |
| Settled/durable | N/A | not persisted. |
| Repeatable/economical | Yes | pure. |

## Per-stage trace

- **survivorsAfterDays:** `head * (1 - dailyMortalityRate) ** days`, pure (`src/farmbench/engine/calibrated-livestock.ts:163-172`). The live mortality authority is `settleMortality`, not this helper (`lat.md/livestock.md#Herds`).
- **selectMatings:** pure ranking of sire/dam candidates; returns `MatingRecommendation[]` and writes nothing (`src/farmbench/engine/livestock-genetics.ts:298-356`). The tool only returns recommendations (`src/farmbench/tools/livestock/registry-livestock-depth.ts:977-1003`), and caller EPDs are discarded (`:1005-1029`).
- **projectHerdStructure:** pure cohort projection (`src/farmbench/engine/livestock-genetics.ts:390-...`); the only caller is a read-only replacement-rate projection (`:694-698`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`, `src/farmbench/engine/livestock-genetics.ts#selectMatings`, `#projectHerdStructure`.
- **Evidence class:** source-verified.

## Notes

Fully functional separation: no projection writes inventory, cash or NAV.
