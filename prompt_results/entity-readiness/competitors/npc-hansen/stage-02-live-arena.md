# Stage 2 — Live arena

Does `createCompetitorArenaState` install the shared arena, and does
`advanceCompetitorArenaState` move it on the canonical tick rather than on a
read?

**Result: Pass (source-verified)**, with one Low observation defect (dead
"fully booked" alert; see [findings-and-fixes.md](findings-and-fixes.md) NH-L1).
No runtime probe.

## Evidence matrix

| Requirement | Public surface / predicate | Handler & engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger & NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Arena installed at run open | none (run creation) | `createRun` sets `state.competitors = createCompetitorArenaState(catalog.competitors, seed)` unless `options.competitors === false` | — | `CompetitorArenaState` on `FarmState.competitors` | `get_competitors`, `get_shared_market`, `get_elevator_slots`, observation `elevator` slice | no ledger | `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` | `source-verified` |
| Open-state shape | — | non-empty seed guard; builds 4 competitor rows from catalog and 7 rolling slots (`SLOT-<year>-<ddd>`) from day 1 | — | `assertCompetitors` in `assertStateInvariants` (unique ids, `bookedUnits <= capacityUnits`, `farmBookedUnits <= capacityUnits`, finite non-negative, valid last-update date) | — | — | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` | `source-verified` |
| Tick system registered | phase `'*'` read tools only; no tool mutates arena | `createCompetitorSystem(catalog)` returns name `competitors`, `run: (state, ctx) => advanceCompetitorArenaState(state, catalog, ctx.completedClock)` | `createStandardSystems` pushes it when `options.competitors !== undefined`; `standardSystemNames` adds `'competitors'`; `runTick` asserts the exact system set and canonical order (`competitors` runs after `supplyShocks`, before `finance`) | — | — | — | `src/farmbench/engine/systems.ts#createStandardSystems`, `#standardSystemNames`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick` | `source-verified` |
| Both tick assemblies wire it | — | `endPhase` default options add `createCompetitorSystem` when both catalog and `state.competitors` exist; `createSession` (dispatcher) builds the same option set | every `end_phase` / `advance_one_day` tick | — | — | — | `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/runner/dispatcher.ts#createSession` | `source-verified` |
| Advance is tick-driven, not read-driven | — | `advanceCompetitorArenaState`: no-op if arena undefined or `targetAbsolute <= currentAbsolute`; loops one day at a time (max 200 years) through `advanceCompetitorArenaOneDay` | tick only | updates NAV/cash/`lastActionYearIndex`/`lastActionDay`, rebuilds `elevatorSlots` with farm mirror from `state.scheduled`, stamps `lastUpdateYearIndex`/`lastUpdateDay` | `get_competitors` reports `lastUpdateYearIndex` / `lastUpdateDay` | NPC NAV/cash persisted; no ledger postings | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`, `#advanceCompetitorArenaOneDay`, `#advanceCompetitorDayEconomics` | `source-verified` |
| Deterministic / idempotent | — | per-competitor `jitterKey = "<sharedMarketId>:<id>:<yearIndex>:<day>"`; no RNG stream; same clock re-run returns the identical state | — | `advanceCompetitorArenaState(first, catalog, clock)` returns `first` | — | — | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` | `source-verified` |
| Observation slice | `get_observation` includes `elevator.slots` (sorted by id) | reads `state.competitors.elevatorSlots` | — | — | `enablingTool: 'get_elevator_slots'`; queue wait days/hours | — | `src/farmbench/engine/observe-views.ts` (`elevator` slice) | `source-verified` |

## Timing convention (observed, not a defect)

`runTick` builds `context.completedClock = state.clock` **before** advancing
(`src/farmbench/engine/tick.ts#runTick`). The competitor system therefore
advances to the last *completed* day. Trace for the first days:

- Opening: `lastUpdateDay = 1`.
- Ticks day 1 M→A, A→E, E→N, N→day 2 M: `completedClock.day = 1`, target 1 → no-op.
- First tick of day 2 (day 2 M→A): `completedClock.day = 2`, target 2 > 1 →
  advances the arena exactly one day to day 2.
- Every later day advances once, so a 365-day run finishes with
  `lastUpdateDay = 365`. The row lags the clock by at most one phase block and
  never double-counts a day.

This matches the convention used by the other tick systems. No defect.

## Gate arithmetic (source-derived)

With the shipped catalog (4 competitors, `contractor_capacity_pct` =
35 + 20 + 55 + 10 = 120):

- `farmReserveUnits = floor(5000 / (4 + 1)) = 1,000`
- `ownerBookedUnits = 1,750 + 1,000 + 2,750 + 500 = 6,000`
- `competitorElevatorQueueUnits = min(5000 − 1000, 6000) = 4,000` bu/day
- every slot: `capacityUnits = 5000`, `bookedUnits = 4000` (0.80 occupancy)
- `bookedUnits` is strictly below `capacityUnits` by construction, which makes
  the alert at `src/farmbench/engine/observe-alerts.ts` (condition
  `slot.bookedUnits >= slot.capacityUnits`) unreachable → **NH-L1 (Low)**.

## Ledger / settlement

The arena never posts to the ledger. Its only settlement effect is the
terminal NAV adjustment in [stage 4](stage-04-scoring-effect.md).
