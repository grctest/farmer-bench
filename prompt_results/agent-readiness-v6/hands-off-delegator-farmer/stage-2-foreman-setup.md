# Stage 2: foreman setup

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Promote or hire foreman | hire_worker role=foreman, promote_worker | labor.ts hire action; single registry | role and employment validated before seam write | n/a | worker role on worker seam | rejection code on bad role | hiring cost ledger | laborToolEntries | source-verified |
| Bounded org tree | assign_report | delegationToolEntries | `assignReport` -> `canSupervise`, span limits, `assertOrgHierarchy` | n/a | worker managerId seam | cycle/over-span code | n/a | delegation.ts:52,140,178 | source-verified |
| No label-only supervisor | assign_report | Caller cannot set managerId directly | Validation uses employment + role, not a caller label | n/a | invariant rejects non-foreman | n/a | n/a | assertOrgHierarchy, invariants-extra.ts | source-verified |

## Complete source trace

`assignReport` is called from `tools/registry/delegation.ts`; `canSupervise` has live callers in `labor.ts` and `community.ts`; `assertOrgHierarchy` is called from `invariants-extra.ts` so cycles, unknown managers, non-foreman supervisors and over-span fail at the invariant boundary. A caller cannot promote an ordinary hand by declaring a manager label.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
