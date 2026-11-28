# Stage 2: foreman setup

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Foreman via hire or promotion | `hire_worker role=foreman`, `promote_worker` | registered in labor/delegation registries | employment + role seam updated | n/a | worker role | n/a | n/a | delegation.ts, labor.ts | source-verified |
| `assign_report` builds a bounded tree | `assign_report` | `assignReport` validates employment | manager span/cycle guards | n/a | org seam | rejection codes | n/a | delegation.ts#assignReport, #assertOrgHierarchy | source-verified |
| Ordinary hand cannot become supervisor by caller label | tool surface | role check enforced | guarded mutation | n/a | invariant | n/a | n/a | delegation.ts#canSupervise, invariants-extra.ts#assertDelegationState | source-verified |

## Complete source trace

`promote_worker`/foreman hire set an employment-backed role; `assignReport` builds a bounded org tree with span-of-control and cycle rejection, and `assertOrgHierarchy`/`assertDelegationState` validate the seam. Enabling hints name the next tool. No ordinary hand becomes a supervisor through a caller label alone.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
