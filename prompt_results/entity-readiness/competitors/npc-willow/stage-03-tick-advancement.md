# Stage 3 — Tick advancement

## Scope

`advanceCompetitorArenaState` moves its units and supply contribution once per tick.

## Status

**Functional** (source-verified): one canonical competitor system, installed at run open, advances
one absolute day at a time and is idempotent on a re-run clock.

## Evidence matrix

| Gate | Result | Symbol / evidence | Class |
|---|---|---|---|
| System object exists | pass | `createCompetitorSystem` (`competitor-arena.ts:331–337`): `name: 'competitors'`, `run → advanceCompetitorArenaState(state, catalog, context.completedClock)` | source-verified |
| Installed at run open (engine) | pass | `facade.ts:314–317` (`endPhase` default systems) | source-verified |
| Installed at run open (dispatcher) | pass | `dispatcher.ts:462–466` (`systemOptions`) | source-verified |
| Canonical order | pass | `CANONICAL_SYSTEM_ORDER` puts `competitors` after `markets` and `supplyShocks`, before `finance` (`tick.ts:26–42`); `createStandardSystems` pushes it in the same slot (`systems.ts:283–285`) | source-verified |
| One tick = one day, not one phase | pass | `advanceCompetitorArenaState` (`competitor-arena.ts:544–572`): compares `lastUpdate` absolute day to `completedClock`; same day ⇒ return `state` unchanged | source-verified |
| Advances without double-counting | pass | loop runs `absolute = currentAbsolute + 1 … boundedAbsolute`, each via `advanceCompetitorArenaOneDay` (`:476`) | source-verified |
| Same-clock no-op | pass | `advanceCompetitorArenaOneDay` (`:486–491`) returns `state` when `lastUpdateYearIndex/Day` equal the clock | source-verified + committed-artifact ("advancement is deterministic and idempotent") |
| Books units (NAV/cash) once | pass | `advanceCompetitorDayEconomics` (`:430–473`) computes `returnBps` and writes `navCents`/`cashCents`; per-row `lastActionYearIndex/Day` updated | source-verified |
| Year-boundary continuity | pass | absolute day = `yearIndex × 365 + (day − 1)` (`:551–554`); day 366 folds to year 1 day 1; elevator slot ids use `yearIndex + floor((absolute − 1) / 365)` (`:283`) | source-verified |
| Runner preview equals engine tick | pass | `advanceCompetitorArena` (`runner/competitors.ts:98`) calls the same `advanceCompetitorDayEconomics`; committed parity test | committed-artifact (test not executed) |
| Supply contribution moves once | partial | `clearSharedMarket` is a **read-only projection** recomputed from acreage; it is not a settlement mutation and does not move market prices. The arena tick itself only moves NAV/cash and refreshes slots. | source-verified |

## Daily step for `npc-willow` (source arithmetic)

`returnBps = DAILY_RETURN_BPS.conservative (2) + customWorkBps + capacityBps + phaseNoise + marketReturnBps`

- `customWorkBps = round((500 / 5000) × 20) = 2` (`bookedCapacityUnits` = 10% of 5,000).
- `capacityBps = min(20, 1 + 2 + 2) = 5` (crew 1, machines 2, crops 2).
- `phaseNoise = competitorJitter(key) × 2 ∈ [-2, 2]`, key `central-iowa-shared-arena:npc-willow:<yr>:<day>`.
- `marketReturnBps = competitorMarketReturnBps(state.market) ∈ [-50, 50]` (symmetric).

So the base return is 9 bps ± 52 bps per day. NAV compounds at `1 + bps/10000`; cash at
`1 + bps/20000`.

## Complete trace

`endPhase` (facade) / `runTick` (dispatcher) → `createStandardSystems` includes
`createCompetitorSystem` → `TickSystem.run` → `advanceCompetitorArenaState(state, catalog, completedClock)`
→ absolute-day loop → `advanceCompetitorArenaOneDay` → map each row through
`advanceCompetitorDayEconomics` → refresh `elevatorSlots` with the farm booking mirror
(`:515–524`) → update `lastUpdateYearIndex`/`lastUpdateDay`.

## Caveats

- No runtime probe (`bun test` not run; dispatcher probe not authorized).
- A tick advances once per **day** even though it is registered as a per-phase system: the
  guard makes phases 2–4 no-ops. This matches `lat.md/runner-internals.md` "arena advancement
  cannot double-count a day".
