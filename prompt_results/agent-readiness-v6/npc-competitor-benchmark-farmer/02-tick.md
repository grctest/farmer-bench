# Stage 2 — Tick

**Question.** Does the arena system advance exactly once per tick, without double
booking or negative capacity, and is it wired into both live session paths?

**Verdict: FULLY FUNCTIONAL (all applicable gates pass). Runtime not re-probed.**

## Evidence matrix

| Gate | Status | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | **Pass** | `createCompetitorSystem` is an exported `TickSystem` with `name:'competitors'` (`competitor-arena.ts#createCompetitorSystem` 172–178); the name is a fixed slot in `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (line 39, index 12, after `supplyShocks`, before `finance`). | source-verified |
| Reachable | **Pass** | Wired in **both** assembly paths: `runner/dispatcher.ts#createSession` (450–454) and `engine/facade.ts#endPhase` (311–313) add `competitors: createCompetitorSystem(catalog.competitors)` when a competitor catalog exists. `engine/systems.ts#createStandardSystems` (201–202) pushes it and `#standardSystemNames` (146) includes `'competitors'`; `runTick` asserts the exact assembled set. | source-verified |
| Executed once / no double booking | **Pass** | `advanceCompetitorArenaState` (266–334) returns `state` unchanged when `arena.lastUpdateYearIndex === completedClock.yearIndex && arena.lastUpdateDay === completedClock.day` (276–281). `createCompetitorSystem.run` passes `context.completedClock` (176). A fresh day bumps NAV/cash by `daily + customWorkBps + capacityBps + phaseNoise`, then refreshes `elevatorSlots` and the last-update date (302–332). | source-verified |
| No negative capacity / bounded state | **Pass** | NAV and cash floored at 0 (304–317); `Math.max(0, Math.min(capacityUnits, prior?.farmBookedUnits ?? 0))` in `elevatorSlots` (143–146); `assertCompetitors` at `invariants-advanced-systems.ts#assertCompetitors` (710–747) rejects over-booked/negative slots. | source-verified |
| Settled / durable | **Pass** | Immutable state return `{ ...state, competitors: { ...arena, competitors, elevatorSlots, lastUpdateYearIndex, lastUpdateDay } }` (319–333). Arena survives every tick and the year boundary because the state object is carried forward; slot ids `SLOT-<year>-<day>` with modulo-365 days preserve a farm reservation across the 7-day rolling window (110–149) and across the year roll (`slotYear = yearIndex + floor((absolute-1)/365)`). | source-verified |
| Deterministic under replay | **Pass** | All draws come from `competitorJitter` → `canonicalHash({ competitorJitter: key })` (51–54) keyed by arena id, competitor id, year and day; catalogue and seed are the only inputs. No `Math.random`, no live farm-state read (282–300). | source-verified |
| Repeatable across seasons | **Pass** | Each `createRun` rebuilds a fresh arena from catalog + seed (`facade.ts#createRun` 197–205), so a second season starts a new arena rather than resuming an old one. | source-verified |

## Complete operational trace

| Element | Detail | Class |
| --- | --- | --- |
| Public tool / action | No public tool starts or advances the tick. The tick is engine-internal (`endPhase` / `createSession`); the public surface only reports the arena (`get_competitors`, `get_shared_market`, `get_elevator_slots`). | source-verified |
| Exact schema / registration / availability | `TickSystem` name `'competitors'` is one of `TickSystemName` (`tick.ts#TickSystemName` 46); `createStandardSystems` builds it only when `options.competitors !== undefined` (`systems.ts#createStandardSystems` 152, 201–202), which is exactly when `catalog.competitors !== undefined` at both call sites. There is no provider-facing schema because no tool invokes the tick. | source-verified |
| Handler | `competitor-arena.ts#createCompetitorSystem.run` → `advanceCompetitorArenaState(state, catalog, context.completedClock)` (175–176). | source-verified |
| Engine mutation | Per-competitor `navCents`, `cashCents`, `lastActionYearIndex`, `lastActionDay`; arena `elevatorSlots` regenerated for the completed day; `lastUpdateYearIndex`/`lastUpdateDay` stamped (304–332). No farm cash/ledger row is written by this system. | source-verified |
| Scheduler / Night caller | `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (line 39); `engine/facade.ts#endPhase` (297–331) assembles and runs it via `createStandardSystems`; `runner/dispatcher.ts#createSession` (435–466) supplies the same system for the session loop. `lat.md/runner-internals.md` line 59–61 describes `runner/competitors.ts#advanceCompetitorArena` as the advancing authority, but that helper has **no live caller** (see `05-reporting.md` and `findings-and-fixes.md` doc-drift note) — the live authority is the engine function. | source-verified |
| Persisted state & invariants | `CompetitorArenaState` and `assertCompetitors` as in `01-opening.md`; full invariant validation runs on Night-close ticks (`facade.ts#endPhase` 293–295, 329–331). | source-verified |
| Observation / alert | `observe-views.ts#elevator slice` (1941–1969) and `observe-alerts.ts` (3268–3282) read the refreshed arena; `get_competitors` publishes `lastUpdateYearIndex`/`lastUpdateDay` (advanced-systems.ts:3036–3037). | source-verified |
| Ledger / NAV settlement | No NPC ledger posting. Farm NAV scoring later reads arena occupancy only (`scoring.ts#scoreFarmRun` 1317–1338, `#npcCapacityNavAdjustmentCents` 1250–1266), not competitor NAV. | source-verified |
| Exact source symbols | `engine/competitor-arena.ts#createCompetitorSystem` (172–178), `#advanceCompetitorArenaState` (266–334), `#DAILY_RETURN_BPS` (41–47), `#competitorJitter` (51–54); `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (26–43); `engine/systems.ts#createStandardSystems` (152–202); `engine/facade.ts#endPhase` (297–331); `runner/dispatcher.ts#createSession` (435–466). | source-verified |

## Notes

- **F109-02 is resolved.** `DAILY_RETURN_BPS` has exactly one definition
  (`competitor-arena.ts:41–47`), re-exported by `runner/competitors.ts` (13, 18–19)
  and `validity/competitors.ts` (17). Grep found no second definition.
- Live-tick wiring into dispatcher/facade is resolved and **not** re-reported.
- `runner/competitors.ts#advanceCompetitorArena` (94–134) uses a different return
  formula (`base + strength*volatile/10`) and is a published helper with no
  production caller. A fixed-seed dispatcher probe was **not** run, so this
  conclusion is static only: "helper has no live caller", not "runtime path
  never executes".
