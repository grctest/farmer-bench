# Stage 2: market timing

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `hire_worker` exposes role, index, phase and aliases | `hire_worker` (M/A/E) | schema published in labor registry | candidate selected from seeded pool | n/a | worker record | n/a | hiring cost | labor.ts#laborToolEntries | source-verified |
| Skill is capped at the seeded week maximum | `hire_worker` | cap enforced | declared skill clamped | n/a | worker skill | n/a | cost by phase | labor.ts:395-422 | source-verified |
| Reliability/no-show are not capped to candidate | `hire_worker` | caller values within fixed ranges | applied directly | n/a | worker seam | n/a | premium only below 0.85 | labor.ts:501-534,569 | source-verified |
| Hiring cost posts once, unique ids | `hire_worker` | headcount/duplicate guards | ledger post | n/a | worker ids | n/a | ledger once | labour-management.ts#hiringCostCents | source-verified |

## Complete source trace

`hire_worker` binds a seeded candidate by `index` and `seasonPhase`, enforces a weekly skill ceiling, and posts a hiring cost that includes a season-phase desperation premium. Reliability and no-show can be declared by the caller within fixed ranges and are only defaulted from the candidate when omitted (H-02), so the intended cost-versus-quality trade-off can be bypassed. Headcount/duplicate guards and cash rollback keep the mechanic safe.

## Stage findings

- H-02: no market ceiling on declared reliability/no-show.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
