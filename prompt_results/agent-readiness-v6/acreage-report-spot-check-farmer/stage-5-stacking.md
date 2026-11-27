# Stage 5: stacking

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Normalized program keys | apply_grant | `normalizeProgramId` (programs.ts:50) | `programStackingConflict`/`programStackingAllowed` | n/a | applications seam unchanged on rejection | `PROGRAM_CONFLICT` | n/a | programs.ts:74,104, registry/programs.ts | source-verified |
| ARC vs PLC | apply_grant arc_plc | Election enum ARC\|PLC | Conflict helper symmetry | n/a | no duplicate election | specific code | no cash | programs.ts:590-618 | source-verified |
| Bookkeeping keys excluded | apply_grant | Normalization filters bookkeeping prefixes | Live handler uses the same helper | n/a | n/a | n/a | n/a | programs.ts:50,74 | source-verified |
| Partial mutation on rejection | apply_grant | Validation before ledger/posting | No write on conflict | n/a | unchanged state | code + reason | no charge | registry/programs.ts | source-verified |

## Complete source trace

`programStackingConflict` and `programStackingAllowed` are live in programs.ts and re-exported to `leases.ts`/public barrels; `normalizeProgramId` feeds both. `PROGRAM_CONFLICT` is a registered domain-rejection code (`lat.md/tool-domains.md:37`), so a rejection is reported as `rejected` rather than a harness fault, and state is unchanged on the refusal.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
