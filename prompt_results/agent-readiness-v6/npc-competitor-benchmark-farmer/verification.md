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
