# Findings and fixes — NPC-competitor benchmark farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F109-01 | High | 3 | NPC contractor-capacity contention is advertised but not applied to the agent. `competitorArenaSummary.npcContractorCapacityPct` is published in observation, but `shareArenaCapacity` is called only from `validity/competitors.ts` (fairness evidence) — no live hiring, contractor-booking or scheduler gate consumes the NPC percentage to shrink the agent's contractor hours. | `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary:245`; `observe-views.ts:3190`; `src/farmbench/runner/competitors.ts#shareArenaCapacity:226` (only caller `validity/competitors.ts:36`) | Wire `shareArenaCapacity` (or a state-derived equivalent) into the contractor-booking/hiring capacity gate so NPC `contractor_capacity_pct` reduces the agent's available contractor hours, with an enabling alternative when capacity is taken. | Seed an arena with a high NPC contractor share; assert the agent's available contractor hours shrink and a documented fallback tool is offered. | No competitors in arena; assert the agent's contractor capacity is unchanged (neutral). |
| F109-02 | Medium | 5 | The live arena and the validity/evidence arena use different daily return tables. `engine/competitor-arena.ts#DAILY_RETURN_BPS` is 2/3/5 (conservative/balanced/aggressive) while `runner/competitors.ts#DAILY_RETURN_BPS` is 1/2/4. Live run state uses the engine table; fairness evidence (`validity/competitors.ts`) uses the runner table, so published standing/rank can drift from the run. | `src/farmbench/engine/competitor-arena.ts#DAILY_RETURN_BPS:35`; `src/farmbench/runner/competitors.ts#DAILY_RETURN_BPS:85`; `src/farmbench/validity/competitors.ts:14-18,36` | Make one table canonical (export it from `engine/competitor-arena.ts`) and have `runner/competitors.ts#advanceCompetitorArena` import it; or have validity evidence read the live arena state instead of building a parallel arena. | Same seed/catalog, same day; assert evidence NAV path equals the live arena NAV path. | Change only one table; assert a drift-detection check fails. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Live tick wired into dispatcher/facade (`dispatcher.ts:462`, `facade.ts:290`, source-verified).
- Elevator-slot contention enforced in delivery gates (`logistics.ts#competitorQueueBuForDay:282`, source-verified).
- Relative rank kept out of official score (`validity/competitors.ts#relativeNavEvidence:36`, source-verified).

## Checked non-findings (no grounded defect)

- `competitorOpeningEconomics` seeds every competitor once from catalog + shared seed (`competitor-arena.ts:51-95`).
- `createCompetitorSystem.run` is idempotent per completed day (`:169-174`).
- `SLOT_FULL` names a next available day (`logistics.ts:1235-1254`).
- Competitors never read live farm state (module docs + seeded-jitter design).
