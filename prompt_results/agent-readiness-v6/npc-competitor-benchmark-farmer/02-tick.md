# Stage 2 — Tick

Does the arena system advance exactly once per simulation day, without double
booking or negative capacity, and persist across ticks and the year boundary?

## Outcome

**Functional (source-verified).** `createCompetitorSystem` is registered as the
canonical `competitors` tick system and calls `advanceCompetitorArenaState` with
the completed clock. The function is idempotent on a repeated clock, advances at
most one day per absolute day, recomputes (never appends) the seven elevator
slots, and is bounded against a corrupt clock.

## Evidence matrix

| Field | Detail |
|---|---|
| Public tool / action | No agent tool; internal tick system `competitors` |
| Registration / availability predicate | `src/farmbench/runner/dispatcher.ts` adds `competitors: createCompetitorSystem(sessionRun.catalog.competitors)` to `systemOptions` only when both `catalog.competitors` and `state.competitors` exist; `src/farmbench/engine/facade.ts` builds the same option for the non-dispatcher run path. `createStandardSystems` / `standardSystemNames` include the slot; `runTick` with `expected` requires the full canonical set. |
| Handler | `src/farmbench/engine/tick.ts#runTick` (captures `completedClock = state.clock`, advances the clock, then runs systems in order) |
| Engine mutation | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` → `advanceCompetitorArenaOneDay` → `advanceCompetitorDayEconomics`; rewrites `state.competitors.competitors[]`, `state.competitors.elevatorSlots` and `lastUpdateYearIndex/lastUpdateDay` |
| Exact symbols | `competitor-arena.ts#createCompetitorSystem`, `advanceCompetitorArenaState`, `advanceCompetitorArenaOneDay`, `advanceCompetitorDayEconomics`, `competitorMarketReturnBps`; `tick.ts#CANONICAL_SYSTEM_ORDER` (slot 13, after `supplyShocks`, before `finance`) |
| Scheduler / Night caller | No separate Night caller; the daily economics runs as part of the tick that closes the day. The arena reads `state.market` as already updated by the `markets` system earlier in the same tick. |
| Persisted state and invariants | `state.competitors` is ordinary `FarmState` and is hashed/persisted with the run. `assertCompetitors` runs on the full invariant hub (Night-close / `FARMBENCH_VALIDATE=always`) and enforces `slot.bookedUnits <= slot.capacityUnits`. `assertSummaryInvariants` runs every tick. |
| Observation / alert | No alert; `state.competitors.lastUpdateYearIndex/lastUpdateDay` are surfaced by `get_competitors` and `get_shared_market` |
| Ledger / NAV settlement | None on the tick; NAV is only affected on read/settlement through `npcCapacityNavAdjustmentForArena` (stage 5) |
| Evidence class | `source-verified` |

## Ordering and no-double-tick reasoning (source-verified)

1. `runTick` copies `completedClock = state.clock` **before** advancing the
   phase. Four phase ticks occur per day.
2. `advanceCompetitorArenaState` compares
   `targetAbsolute = completedClock.yearIndex * 365 + (completedClock.day - 1)`
   with the arena's `currentAbsolute`. Within a day the completed clock is
   unchanged, so the second, third and fourth phase ticks are no-ops.
3. On the tick that rolls into day *N+1*, the completed clock is day *N*, so the
   arena advances to day *N*. Each absolute day is therefore applied once, and a
   re-run or restored clock cannot double-advance.
4. `advanceCompetitorArenaOneDay` itself rejects an arena whose
   `lastUpdateYearIndex/lastUpdateDay` already equals the supplied clock, which
   is a second guard.
5. `elevatorSlots` is recomputed from the catalog roster on every advance (with
   slot ids `SLOT-<slotYear>-<absolute day modulo 365>`), so a day can never
   accumulate duplicate bookings; farm `scheduled` delivery rows are mirrored
   into `farmBookedUnits` and clamped to `capacityUnits - bookedUnits`.

## Boundary behaviour

- **Year boundary:** slot ids carry `SLOT-<slotYear>-<day>`, and the absolute-day
  loop increments `yearIndex = floor(absolute / 365)` and `day = absolute % 365 + 1`.
  The arena does not reset at the year boundary; it continues compounding into
  the next year (intended for multi-year runs).
- **Replay determinism:** `competitorJitter` is a `canonicalHash` draw and
  `advanceCompetitorDayEconomics` adds only catalog behaviour, booked capacity,
  crew/machine/crop counts, the day-keyed jitter and the public market return.
  The same arena + completed clock therefore yields the same state.
- **Corrupt-clock bound:** the loop is capped at 365 × 200 days.
- **Day lag:** because the arena advances against the *completed* day, its
  `lastUpdateDay` is one behind `state.clock.day` until the night tick of the
  last day. The arena is at day 365 after the night tick that closes day 365.

## Gate check

| Gate | Result |
|---|---|
| Executed | Pass — tick system wired in both facade and dispatcher assemblies |
| Settled and durable | Pass — state persists in the snapshot and is invarianted; no double booking |
| Repeatable | Pass — deterministic replay; a new `createRun` builds a fresh arena |

## Notes / findings touched

- `lastUpdateDay` trailing the live clock by one day is a reporting nuance, not
  a defect: `get_competitors` reports both the arena timestamp and the live
  clock, and the settlement uses the terminal state.
- **NPC-03** (Medium): the tick advances NAV and cash only; competitor `standing`
  is never recomputed, so the field is static for the whole season.

---

## Implementation status (2026-12-31)

Stage 2 remains **functional**. NPC-03 is closed: `advanceCompetitorDayEconomics`
now updates bounded standing, and the runner preview matches the engine tick.
