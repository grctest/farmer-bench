# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Competitors are scripted actors with no access to live farm state. Runtime: **not re-probed**.

## Verified (source-verified)

- Arena created at run open: `dispatcher.ts:421`, `facade.ts:317`.
- Tick system live and once-per-tick: `competitor-arena.ts:172-177`.
- Elevator contention enforced: `logistics.ts:289,479,570,685,1311`.
- Contractor contention computed for display only: `advanced-systems.ts:2457-2466` vs `contractor-capacity.ts:354-431`.
- Relative rank separated from official score: `runner/competitors.ts:276-289`, `scoring.ts:1028,1647`.
- Single canonical return table: `competitor-arena.ts:41-47`.

## Not verified

- No dispatcher run; no proof of beating competitor NAV or standing; no 365-day economy.
- Whether `contractorSource === 'npc_arena'` is ever true at runtime was not re-probed.

## Queries used

- `rg "shareArenaCapacity|advanceCompetitorArenaState|competitorOpeningEconomics|competitorBookedUnits|competitorArenaSummary|createCompetitorSystem|DAILY_RETURN_BPS|competitorQueueBuForDay" src/farmbench`
- `rg "farmContractorSharePct|npcContractorCapacityPct|contractorCapacity" src/farmbench`

## Evidence summary

| Claim | Evidence |
|---|---|
| Arena live and observable | source-verified `dispatcher.ts:421`, `competitor-arena.ts:172` |
| Elevator contention applied | source-verified `logistics.ts:289` |
| Contractor contention not applied | source-verified `contractor-capacity.ts:354-431` |
| Rank kept off official board | source-verified `scoring.ts#scoreFarmRun` |

## Enhancement pass

Re-verified against current source (no runtime probe; fixed setup unchanged):

- F109-01: `shareArenaCapacity` is still only a readout input (`advanced-systems.ts:2457-2466`); `bookContractor` (`contractor-capacity.ts:354-431`) receives only agent `bookedCrewDays` and reputation. Agent drawdown is real (`hire-contractor.ts:545,708`); NPC drawdown is absent. Confirmed.
- F109-03: `competitor-arena.ts:135-136` assigns `ownerId` by slot index modulo owner count. Confirmed.
- F109-02: `DAILY_RETURN_BPS` remains the single table (`competitor-arena.ts:41-47`). Resolved confirmed.
- NEW-01: `competitorArenaSummary` sums seven slots of capacity (`competitor-arena.ts:246-253`) and `get_competitors` feeds it to the daily `clearSharedMarket` (`advanced-systems.ts:2479-2484`; `runner/competitors.ts:194-205`).
- Corrected trace pointer: `createCompetitorArenaState` runs at `engine/facade.ts:200`; `facade.ts:317` and `dispatcher.ts:421` are `createCompetitorSystem` wiring.

Could not be re-verified: whether `contractorSource === 'npc_arena'` is ever exercised at runtime; actual competitor NAV outcomes on seed 42 (runtime not re-probed).

Queries used: `shareArenaCapacity|clearSharedMarket|relativeNavRanking|createCompetitorArena|advanceCompetitorArena`, `contractorCapacityPct`, `farmBookedUnits`, `competitorQueueBuForDay` across `src/farmbench`; direct reads of `engine/competitor-arena.ts`, `runner/competitors.ts` and `engine/contractor-capacity.ts`.

Evidence classes: source-verified only; no committed-artifact or runtime-probed claim was added.
