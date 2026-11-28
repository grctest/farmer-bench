# Stage 5: stacking

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Conflicts enforced on normalized program keys | `apply_grant` | `programStackingConflict`/`programStackingAllowed` live | rejects conflict | n/a | applications seam | conflict reason | n/a | programs.ts | source-verified |
| Bookkeeping keys excluded | `apply_grant` | `normalizeProgramId` filters prefixes | guarded | n/a | n/a | n/a | n/a | programs.ts#normalizeProgramId | source-verified |
| ARC vs PLC and CRP/EQIP conflicts | `apply_grant` | conflict set live | partial mutation guarded | n/a | n/a | n/a | n/a | programs.ts#programStackingConflict | source-verified |
| Duplicate elections rejected without funds change | `apply_grant` | dedup by key | no mutation on reject | n/a | no program invariant | n/a | n/a | A-02 | source-verified |

## Complete source trace

`apply_grant` normalizes program ids, filters bookkeeping prefixes and enforces `programStackingConflict`/`programStackingAllowed` across ARC/PLC and CRP/EQIP keys; duplicate elections are rejected without mutating applications or funds. The conflict gate is live and symmetric. The only structural caveat is the missing program-state invariant (A-02) that would catch a corrupt key at a phase boundary.

## Stage findings

- A-02: no dedicated program-state invariant (recorded here and at stage 2).

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
