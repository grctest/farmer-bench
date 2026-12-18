# Stage 3 - Tick advancement

Entity: `npc-willow` (Willow Creek Apiary). Fixed configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence basis: source-first read; nothing here is `runtime-probed`.

**Question.** `advanceCompetitorArenaState` moves its units and supply contribution once per tick.

## Evidence matrix

| Gate / claim | Exact symbol or path | Class | Verdict |
|---|---|---|---|
| Competitor system is in the canonical tick set | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` line 39 (slot 12, after `supplyShocks`, before `finance`) | source-verified | pass |
| System is installed for runs | `src/farmbench/engine/facade.ts#endPhase` lines 311-314; `src/farmbench/runner/dispatcher.ts#createSession` lines 450-454 | source-verified | pass |
| Exactly one system, no duplicate | `src/farmbench/engine/tick.ts#validateSystemOrder` lines 144-163 | source-verified | pass |
| Advance is once per simulated day | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` lines 266-281 (guard on `lastUpdateYearIndex/Day`) | source-verified | pass |
| No double count on replay | same guard; `lastUpdate*` written at lines 330-331 | source-verified | pass |
| Reads only the arena and clock | lines 271-275: `state.competitors`, `completedClock`; per-competitor data from `catalog.competitors` | source-verified | pass |
| Mutates only the arena | returns `{...state, competitors: {...}}` lines 319-333 | source-verified | pass |
| Persists across ticks and the year boundary | `CompetitorArenaState` on `FarmState` (`src/farmbench/engine/state/advanced-systems-state.ts` lines 191-199); slot ids `SLOT-<year>-<day>` with modulo-365 day (lines 125-149) | source-verified | pass |
| Invariants accept the state | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` lines 710-772 | source-verified | pass |
| Same seed reproduces the arena | opening hash + pure daily key; no RNG state | source-verified | pass |
| A second season adds no phantom units | competitor list is `map`ped; slots are exactly seven regenerated per day | source-verified | pass |
| Day 1 advances | opening stamp is day 1 (line 166), so the day-1 guard blocks | source-verified | **fail** |
| One advancement authority | `advanceCompetitorArenaState` is live; `src/farmbench/runner/competitors.ts#advanceCompetitorArena` has no production caller | source-verified | **fail** |

## Complete trace

1. **Assembly.** `endPhase` builds `StandardSystemOptions` and adds `competitors: createCompetitorSystem(run.catalog.competitors)` when the catalog has competitors (`src/farmbench/engine/facade.ts` lines 304-314). `createSession` does the same for tool sessions (`src/farmbench/runner/dispatcher.ts` lines 435-456). `createStandardSystems` pushes it between supply shocks and finance (`src/farmbench/engine/systems.ts` lines 198-203), and `standardSystemNames` expects the same slot (lines 130-149).
2. **Handler.** `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` (lines 172-178) returns `{name:'competitors', run: (state, context) => advanceCompetitorArenaState(state, catalog, context.completedClock)}`.
3. **Clock.** `src/farmbench/engine/tick.ts#runTick` advances the clock first and passes the pre-advance clock as `completedClock` (lines 94-104). On the first tick the completed clock is day 1, which equals the opening `lastUpdateDay` (1), so the arena does not advance on day 1. It advances on the first tick of each of days 2-365: **364 advances in a 365-day run**.
4. **Mutation.** `advanceCompetitorArenaState` maps every competitor. For each it resolves the catalog definition, behaviour (`conservative` -> 2 bps), `customWorkBps = round(capacityUnits/5,000 * 20)`, `capacityBps = min(20, crew + machines + crops)`, `phaseNoise = competitorJitter("<sharedMarketId>:<id>:<year>:<day>") * 2`, then `returnBps = round(daily + customWorkBps + capacityBps + phaseNoise)`, `navCents = max(0, round(prev * (1 + returnBps/10,000)))`, `cashCents = max(0, round(prev * (1 + returnBps/20,000)))` (lines 282-318).
5. **Slots.** `elevatorSlots` regenerates the rolling seven-day window from the completed clock, keeps `farmBookedUnits` for matching slot ids, and stamps one round-robin `ownerId` per slot (lines 110-150, 324-329). See stage 4 and NW-10.
6. **Persistence.** The returned arena is part of `FarmState`; it is committed through the normal snapshot path and re-validated on read by `assertCompetitors`. Every array is a fixed-length map/regeneration, never an append, so a second season cannot accumulate phantom competitor or slot rows.

## Source-derived arithmetic for `npc-willow` (not runtime-probed)

- Per-advance return: daily `2` + custom-work `round(500/5,000*20) = 2` + capacity `min(20, 1+2+2) = 5` + noise in `[-2,2]` = **7 to 11 bps/day**.
- Over the 364 advances of one crop year: NAV factor **1.290** to **1.492**; cash factor **1.136** to **1.222** (cash compounds at half the return). Starting from the seed-1 opening NAV of 50,976,718 cents, the terminal range would be about 65,764,554 to 76,061,851 cents.
- The daily noise key contains no run seed, so two runs with different seeds share the same sequence of daily return multipliers; only the opening NAV differs.

## Verdict

**Partial.** The arena is reachable, executes once per simulated day, books without duplicates and persists deterministically. The day-1 no-op and the shadow runner advance are defects of completeness/authority, not of duplication.

## Findings

- **NW-15 (Low)** - the opening `lastUpdateDay: 1` stamp suppresses the day-1 advance, so the arena books 364 days in a 365-day year.
- **NW-11 (Medium)** - two advancement models exist; the documented runner `advanceCompetitorArena` is not called in production and uses a different return formula from the live engine tick.
- **NW-17 (Low)** - daily jitter is keyed on `sharedMarketId/year/day`, not the run seed, so the daily return sequence is identical across seeds.
