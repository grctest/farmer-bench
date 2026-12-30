# Stage 13 — Event-driven equity and patronage durability

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify capital-call and patronage events mutate persisted equity and cash on the next tick; `get_community` reflects updated co-op standing; the 4.2 km distance distinguishes `neighbour-coop` from `npc-prairie`; equity and call history carry across the year boundary without reset or duplication.

## Evidence matrix

| Check | Symbol / tool | Behaviour | Persistence | Evidence |
|---|---|---|---|---|
| Day-30 call event | `scheduleEngineCoopCapitalCall` (`lending-night.ts:161`) | schedules one call per year | `scheduled`, applications key | source-verified |
| Due settlement | `settleDueCoopCapitalCalls` | posts equity/cash, emits notice | `coop.equityCents` | source-verified |
| Patronage event | `patronageNight` | day 365 cash + equity | ledger once keys, `lastPatronageYearIndex` | source-verified |
| Year boundary | `coopDaysSinceDeparture`, `coopCallDeferrals`, `deliveredBushels` | cumulative, year-keyed | survives | source-verified |
| `get_community` reflects standing | `communityReport` | reads `state.neighbours` | updated by `adjustNeighbourStanding` | source-verified |
| 4.2 km distance | `neighbours.json` + `haulDistanceKm` (`registry/logistics.ts:222-237`) | co-op reads 4.2 km; `npc-prairie` is in the competitor arena | distinct | source-verified |
| Duplication risk | `schedule_coop_capital_call` vs engine | **reissue risk** (COOP-H6) | guard missing | source-verified |
| Default event | `applyCoopCallDefault` | never reached (COOP-C1) | - | source-verified |

## Findings

- Capital-call and patronage events mutate persisted equity and cash and are idempotent for the ordinary member path; `get_community` sees the neighbour standing.
- The working `neighbour-coop` is at 4.2 km north, clearly distinct from `npc-prairie` ("Prairie Grain Partners") in the competitor arena; the haul distance helper reads the neighbour's catalog distance for `coop_contract`.
- **Defects:** the default event is unreachable (COOP-C1); the scheduled-call year guard is missing so a call can be duplicated after early payment (COOP-H6); and a departed/failed member can still accrue post-departure patronage (COOP-C2).
