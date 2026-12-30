# Stage 3 — Tick advancement

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Scope: `advanceCompetitorArenaState` moves booked units and market pressure once per tick with no duplicate bookings.

## Evidence configuration

- Seed (for any follow-up): `orchard-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `createRun({ seed: 'orchard-audit-2026' })`, standard opening catalog
- Horizon: 365 days / 1,460 ticks
- Runtime probe: not run

## Pass/fail gates

| Gate | Requirement | Current evidence | Result |
|---|---|---|---|
| Installed | Arena system is installed at run open and in sessions | `facade.ts#endPhase` adds `createCompetitorSystem` when catalog and state arenas exist (lines 314-317); `dispatcher.ts#createSession` adds it to `StandardSystemOptions` (lines 462-467); `standardSystemNames` includes `competitors` when supplied (`systems.ts:225`). `source-verified` | Pass |
| Ordering | Runs in the canonical tick slot | `CANONICAL_SYSTEM_ORDER` places `competitors` between `supplyShocks` and `finance`; `createStandardSystems` appends it after supply shocks and before finance. `source-verified` | Pass |
| Cadence | Advances once per completed day without duplicate bookings | `createCompetitorSystem` passes `context.completedClock` to `advanceCompetitorArenaState`; absolute-day comparison returns the original state when the completed day has not advanced. The function loops day by day for a skipped clock. `source-verified` | Pass |
| Position state | Booked units and market pressure move with the arena | `advanceCompetitorArenaOneDay` updates NAV/cash and refreshes `elevatorSlots`, but `bookedUnits` is recomputed from the static catalog roster every day; no market-pressure quantity is persisted or consumed by settlement. `source-verified` | Partial (NO-09) |
| Idempotence | Re-running the same completed clock cannot double-apply | `advanceCompetitorArenaState` compares `targetAbsolute <= currentAbsolute` and returns the same object; `advanceCompetitorArenaOneDay` also guards the same date. `source-verified` | Pass |
| Determinism | No caller seed or private state changes the path | `advanceCompetitorArenaState` accepts the catalog and clock; it reads the shared public `state.market` close for `competitorMarketReturnBps` and mirrors `state.scheduled` delivery reservations into the shared slot projection. The NPC economics themselves are deterministic and do not read private farm inventory or decisions. `source-verified` | Pass with shared-input note |

## Complete trace

| Public tool / action | Catalog row | Handler | Engine mutation | Observation | Ledger / NAV effect | Exact source symbol(s) | Evidence class |
|---|---|---|---|---|---|---|---|
| Phase advance (`end_phase` / `end_day` driving the dispatcher; `runTick` in facade) | `npc-orchard` definition supplies 20% capacity, balanced behaviour, 2 crew, 3 machines, 2 crop ids | `createCompetitorSystem` runs `advanceCompetitorArenaState`; private `advanceCompetitorArenaOneDay` and `advanceCompetitorDayEconomics` apply the daily update | Competitor `navCents` and `cashCents` are multiplied by `1 + returnBps / 10_000` and `1 + returnBps / 20_000`; timestamps are stamped; elevator slots are rebuilt for the next seven-day window | `get_competitors` reports the new NAV, cash and `lastUpdateDay`; `get_elevator_slots` reports the rolling slots | No ledger postings for an NPC; the NPC NAV is not an agent NAV bucket. The farm's terminal NAV receives a separate occupancy adjustment in `scoreFarmRun`, not a per-tick posting | `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` (lines 331-337), `#advanceCompetitorArenaState` (lines 544-572), `#advanceCompetitorArenaOneDay` (lines 476-541), `#advanceCompetitorDayEconomics` (lines 430-473) | `source-verified` |
| Runtime tick installation | Same row | `createStandardSystems` includes the `competitors` slot; `runTick` advances the clock before systems and passes `completedClock` | See above | Canonical system set assertion includes `competitors` when the arena exists | None beyond the daily NPC state change | `src/farmbench/engine/systems.ts#createStandardSystems` (lines 231-286), `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26-43), `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/runner/dispatcher.ts#createSession` | `source-verified` |
| Shared-market read | Same row | `competitorMarketReturnBps` reads `state.market` prices against `basePricesCents` | Read-only; contributes a bounded signed market term to the NPC's daily return | No agent-visible market-pressure field; the NPC's own NAV changes | Does not move the farm's market prices or local basis (NO-09) | `src/farmbench/engine/competitor-arena.ts#competitorMarketReturnBps` (lines 133-153), `#advanceCompetitorDayEconomics` (line 460) | `source-verified` |

## Cadence detail

The design documents describe an "NPC tick" but the tick system is deliberately daily-idempotent: `completedClock` is the pre-advance clock, and `advanceCompetitorArenaState` advances only when the absolute completed day is later than `lastUpdateDay`. On ordinary four-phase days it mutates once at the day boundary; repeated same-day calls return the same state. This is consistent with `lat.md/events-markets.md` and `lat.md/runner-internals.md` and avoids duplicate bookings, but it means the source does not literally move booked units on every phase tick.

## Result

The tick is installed, ordered, deterministic, and idempotent, but the shared-market pressure loop is not live in the engine: NPC acres are not turned into a persisted market-pressure term that changes basis or settlement (NO-09). Booked units remain roster-derived rather than demand-derived. **Stage 3 is partially functional.**

