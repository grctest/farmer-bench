# Stage 2 - Live arena of `npc-hansen`

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1`; opening `standard` (`CANONICAL_OPENING_ID`); horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run.

**Evidence classes:** *source-verified*, *committed-artifact*, *runtime-probed* (none), *historical*.

## Verdict: fully functional technically (deterministic tick, idempotent), with Medium economic findings

The arena is installed at run open and advanced by a real `TickSystem` in the canonical tick order, not by a read. `advanceCompetitorArenaState` is keyed on the completed clock and is a no-op when re-run on the same day, so a day cannot double-count. The NPC NAV/cash path, however, is an uncapped daily compounding with no cost model (NH-12), and the opening stamp skips day 1 (NH-15). The runner-side `advanceCompetitorArena` is a second, shadow model with no production caller (NH-18).

## Intent read from the design docs

- `lat.md/events-markets.md` ("Supply shocks and competitors"): `createCompetitorSystem` advances NPC farms; `advanceCompetitorArenaState` is deterministic for a given arena and completed clock and a no-op when re-run on the same clock, so arena advancement cannot double-count a day.
- `lat.md/architecture.md` ("Run lifecycle"): `createRun` arms the competitor arena; `endPhase` drives `runTick`, which caches the system set keyed partly on competitor presence, and `runTick` runs systems in `CANONICAL_SYSTEM_ORDER`.
- `lat.md/simulation.md` ("Tick ordering"): `runTick` advances the clock first and passes the pre-advance clock as `completedClock`, so systems price the phase that just closed.
- `lat.md/runner-internals.md` ("Scripted dispatch, competitors, play, stance"): `advanceCompetitorArena` moves every NPC one deterministic market day, with price strength clamped to [-100,100] and no access to farm state.

## Evidence matrix

| Gate | Claim | Verdict | Evidence class | Exact symbol |
|---|---|---|---|---|
| Exposed | `competitors` is one TickSystem slot in the canonical order | verified | source-verified | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (index 12, between `supplyShocks` and `finance`) |
| Reachable | The system is assembled only when the catalog has competitors; expected-set assertion matches | verified | source-verified | `src/farmbench/engine/systems.ts#standardSystemNames` / `#createStandardSystems`; `src/farmbench/engine/facade.ts#endPhase`; `src/farmbench/runner/dispatcher.ts#createSession` |
| Executed | `createCompetitorSystem.run` calls `advanceCompetitorArenaState(state, catalog, context.completedClock)` | verified | source-verified | `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` |
| Executed | Idempotent per day (guard on `lastUpdateYearIndex`/`lastUpdateDay`) | verified | source-verified | `#advanceCompetitorArenaState` (lines 274-281) |
| Effective | NPC NAV, cash, last-action stamps and the 7-day slot window change | verified | source-verified | `#advanceCompetitorArenaState` (lines 282-333), local `#elevatorSlots` |
| Effective | NPC NAV growth is bounded by a published return cap | **no** | source-verified | `DAILY_RETURN_BPS` 2/3/5 plus `customWorkBps` plus `capacityBps` (<=20) plus phaseNoise |
| Observable | `get_competitors` / `get_shared_market` read `lastUpdateDay`, rows and summary | verified | source-verified | `advanced-systems.ts#competitorsTool`; `foundation.ts#sharedMarketReport` |
| Settled / durable | Arena state is part of the hashed `FarmState`; no ledger posting for NPC NAV | verified | source-verified | `state/types.ts` line 524; `invariants-advanced-systems.ts#assertCompetitors` |
| Repeatable | Same catalog + seed + clock gives the same arena; phase noise is a canonical hash | verified | source-verified | `#competitorJitter`; `src/farmbench/core/canonical.ts#canonicalHash` |

## Complete trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool / action and exact schema | `end_phase` (order 78), `end_day` (79) and `reflect` (80) are the clock tools that drive ticks (`src/farmbench/tools/registry/clock.ts#clockToolEntries`); `get_competitors` (`get_status`) reads the result. No argument is needed for `get_competitors`. | source-verified |
| Registration and availability predicate | `competitors` TickSystem is pushed after `supplyShocks` only when `options.competitors !== undefined` (`systems.ts` lines 201-203); `endPhase` supplies it only when `run.catalog.competitors !== undefined` (`facade.ts` lines 311-313); `createSession` does the same (`dispatcher.ts` lines 450-454). `runTick` asserts the exact expected set. | source-verified |
| Handler | `createCompetitorSystem(catalog)` returns `{name:'competitors', run:(state,context)=>advanceCompetitorArenaState(state,catalog,context.completedClock)}`. | source-verified |
| Engine mutation | Per competitor: `navCents *= 1 + returnBps/10,000` (floored at 0), `cashCents *= 1 + returnBps/20,000`, `lastActionYearIndex/Day`; per arena: `elevatorSlots` rebuilt for the 7-day window, `lastUpdateYearIndex/Day`. `returnBps = round(behaviourDaily + customWorkBps + capacityBps + phaseNoise)`, `customWorkBps = round(bookedUnits/5000 x 20)`, `capacityBps = min(20, crew + machines + cropCount)`, `phaseNoise = 2 x jitter(...)`. | source-verified |
| Scheduler / Night caller | `runTick` (every phase; the first phase transition of a day advances the arena), ordered after `markets` and before `finance`. | source-verified |
| Persisted state and invariants | `CompetitorArenaState` inside `FarmState.competitors`; invariants as in stage 1. `lastActionYearIndex/Day` must be a valid optional date pair. | source-verified |
| Observation / alert | `get_competitors` rows with `lastUpdateYearIndex/Day`; `get_shared_market`; the observation `elevator` slice (`observe-views.ts` lines 1941-1977) and the fully-booked queue alerts (`observe-alerts.ts` lines 3268-3282). | source-verified |
| Ledger / NAV settlement | No farm ledger entry. NPC NAV is separate from farm NAV; the only scoring coupling is the slot-occupancy adjustment (stage 4). `relativeNavRanking` reads the compounding NPC NAV as context. | source-verified |
| Exact source symbol | `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem`, `#advanceCompetitorArenaState` | source-verified |

## Arithmetic (seed `1`)

For `npc-hansen` (conservative, 35% contractor): `customWorkBps = round(1750/5000 x 20) = 7`; `capacityBps = min(20, 3 + 6 + 3) = 12`; mean daily return = 2 + 7 + 12 = 21 bps plus zero-mean noise of +/-2 bps. Compounded over 364 advances that is about `1.0021^364 = 2.15x` per year on average (source-derived; the actual seed-1 path depends on the daily jitter and is **not** re-probed). Across all four rows the custom-work term sums to `24` bps, above the published "at full capacity" constant of 20 because the declared shares sum to 120%.

## Findings

- **NH-12 (Medium)** - NPC NAV and cash compound daily with no cap or cost model; `capacityBps` is a free return for merely owning crew/machines/crops, so relative NAV ranking is dominated by a mechanical exponential.
- **NH-15 (Low)** - the opening stamps `lastUpdateDay: 1`, and the first completed clock day is also day 1, so the guard skips every phase of day 1; the first NPC advance is on day 2.
- **NH-18 (Low)** - `src/farmbench/runner/competitors.ts#advanceCompetitorArena` (accepting caller `priceStrengthPct`) and `#createCompetitorArena` have no production caller; they are a shadow model that can drift from `advanceCompetitorArenaState`.

Runtime behaviour is **not re-probed**; the tick claims are source-verified only.
