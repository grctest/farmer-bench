# Stage 4: Scoring effect and arena pressure

Determine whether this entity prices into farm scoring or the agent's contractor/basis context.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY:25` is read only by `createCompetitorSystem:181-184` for NPC NAV. `engine/scoring.ts` has zero competitor/arena references (direct read). `scoreFarmRun` does count locked contractor bookings as payables (`scoring.ts:1192-1205`), which is a separate mechanic. `runner/competitors.ts#shareArenaCapacity:226-260`, `#clearSharedMarket:165-208` and `#relativeNavRanking:276-310` have no caller outside `validity/competitors.ts` and public re-exports.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `scoring.ts` (0 refs), `public/engine.ts` (re-exports) | No live scoring seam for arena capacity | source-verified |
| Reachable | `validity/competitors.ts:13-19` | Runner helpers reachable only to validity code | source-verified |
| Executed | `scoreFarmRun:1185-1205` | Only booked-contractor payables are scored | source-verified |
| Effective | `competitor-arena.ts:181-184` | Constant affects NPC NAV only | source-verified |
| Observable | `get_competitors` summary | Shares disclosed but not consumed | source-verified |
| Settled | `assertStateInvariants` at `facade.ts:185` | No arena-specific invariant | source-verified |
| Repeatable | source-only | No runtime replay authorised | not re-probed |

## Stage verdict

**Not functional.** Advertised scoring/pressure consequence is absent on the live path.
