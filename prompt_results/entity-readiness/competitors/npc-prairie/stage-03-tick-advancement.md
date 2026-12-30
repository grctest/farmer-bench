# Stage 3 — Tick advancement

Audit date: 2026-12-28. Seed: `npc-prairie-audit-2026-12-28`. Ruleset: `realism_v1`.
Opening: `standard`. Horizon: 365 days (1,460 ticks).

## Scope

`advanceCompetitorArenaState` books units and updates pressure once per tick,
with no duplicate bookings.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Reachable | Competitor system is installed in the canonical system set | `createStandardSystems` `src/farmbench/engine/systems.ts:283-285`; `standardSystemNames` `:225`; `CANONICAL_SYSTEM_ORDER` `src/farmbench/engine/tick.ts:26-43` | source-verified | pass |
| Reachable | Run-open default assembly attaches the competitor system | `endPhase` `src/farmbench/engine/facade.ts:314-317` | source-verified | pass |
| Reachable | Dispatcher session assembly attaches the competitor system | `src/farmbench/runner/dispatcher.ts:463-467` | source-verified | pass |
| Executed | Tick system delegates to the arena advance | `createCompetitorSystem` `src/farmbench/engine/competitor-arena.ts:331-338` | source-verified | pass |
| Executed | Advance is idempotent on the same day (no duplicate booking) | `advanceCompetitorArenaState` `competitor-arena.ts:544-572`; `advanceCompetitorArenaOneDay` guard `:486-491` | source-verified | pass |
| Executed | NAV and cash advance once per day with bounded ≥ 0 values | `advanceCompetitorDayEconomics` `competitor-arena.ts:430-467` | source-verified | pass |
| Executed | Capacity never goes negative | `competitorBookedUnitsForPct` `:65-67`; `competitorElevatorQueueUnits` `:215-239` | source-verified | pass |
| Settled | Arena timestamp and slots persist in state (and in the state hash) | `lastUpdateYearIndex` / `lastUpdateDay` `:533-536`; `stateHash` `facade.ts:447` | source-verified | pass |
| Repeatable | Preview `advanceCompetitorArena` matches the engine tick | `advanceCompetitorArena` `src/farmbench/runner/competitors.ts:98-143` | source-verified; committed-artifact (`enh-competitor-arena-authority.test.ts`: "runner preview NAV equals the engine tick NAV") | pass |
| Repeatable | Deterministic on a fixed seed/clock | `competitorJitter` + `advanceCompetitorDayEconomics` | source-verified; committed-artifact ("advancement is deterministic and idempotent") | **partly** — derived, not runtime-probed (NP-04 caveat) |

## Complete trace

1. **Catalog row.** `npc-prairie` (`competitors.json:31-45`) contributes
   `behaviour = aggressive`, `labour_crew = 5`, `machine_count = 9`,
   `crop_ids = ["corn","soybean"]` (2 crops), `contractor_capacity_pct = 55`.

2. **Arena handler.** `createCompetitorSystem(catalog)` returns a `TickSystem`
   named `competitors` whose `run` calls
   `advanceCompetitorArenaState(state, catalog, context.completedClock)`.

3. **Engine mutation.** `advanceCompetitorArenaState` (`:544-572`):

   - returns the state unchanged when there is no arena (`:549`);
   - computes `currentAbsolute` / `targetAbsolute` from
     `(yearIndex * 365 + day - 1)` and returns unchanged when
     `targetAbsolute <= currentAbsolute` (`:550-554`);
   - advances one day at a time, bounded to 200 years, so a skipped/restored
     clock reproduces the same day-by-day NAV path (`:556-568`);
   - per day, `advanceCompetitorArenaOneDay` (`:476-542`) re-derives
     `elevatorSlots`, refreshes `lastUpdateYearIndex`/`lastUpdateDay`, and
     advances each competitor through `advanceCompetitorDayEconomics`.

   `advanceCompetitorDayEconomics` (`:430-467`):

   ```text
   customWorkBps = round(bookedCapacityUnits / 5000 * 20)
   capacityBps   = min(20, crew + machineCount + cropCount)
   phaseNoise    = competitorJitter(jitterKey) * 2
   returnBps     = DAILY_RETURN_BPS[behaviour]
                 + customWorkBps + capacityBps + phaseNoise + marketReturnBps
   navCents      = max(0, round(navCents * (1 + returnBps / 10_000)))
   cashCents     = max(0, round(cashCents * (1 + returnBps / 20_000)))
   ```

   `DAILY_RETURN_BPS` (`:97-105`) is the single canonical table
   (conservative 2, balanced 3, aggressive 5) and is re-exported from
   `runner/competitors.ts:20`.

   Source-derived for `npc-prairie` (aggressive):

   - `bookedCapacityUnits = round(5000 * 55 / 100) = 2750`
   - `customWorkBps = round(2750 / 5000 * 20) = 11`
   - `capacityBps = min(20, 5 + 9 + 2) = 16`
   - deterministic mean daily return = `5 + 11 + 16 = 32 bps` plus
     `phaseNoise` in `[-2, 2]` and `marketReturnBps` in `[-50, 50]`
     (`competitorMarketReturnBps` `:133-154`, clipped by
     `NPC_MARKET_RETURN_BAND_BPS = 50`).

   No negative capacity: `competitorBookedUnitsForPct` clamps
   `contractor_capacity_pct` to `[0, 100]`; `competitorElevatorQueueUnits`
   caps pooled NPC units at `5000 - floor(5000 / (N + 1)) = 4000` for the
   four-competitor catalog.

4. **Observation.** Each day the tick exposes updated
   `lastUpdateYearIndex`/`lastUpdateDay` and the refreshed
   `elevatorSlots` window through `get_competitors`; the NAV effect is read via
   `navFor`. The tick itself writes no ledger posting.

5. **Ledger / NAV effect.** The arena's own NAV/cash are bytes in
   `state.competitors` and move only through
   `advanceCompetitorDayEconomics`. The farm ledger is untouched by the arena
   tick; the farm sees the arena through the shared-gate reads (stage 4) and
   the occupancy NAV bucket (stage 5).

6. **Cadence.** The clock runs 4 phases/day. The arena system is invoked each
   phase, and its `(yearIndex, day)` idempotence guard means only the first
   invocation of a new day advances the arena — i.e. exactly one arena day per
   simulated day, not four. That is the documented cadence and prevents
   duplicate bookings.

7. **Year boundary.** `elevatorSlots` (`:257-308`) keys slots as
   `SLOT-<slotYear>-<day>` with `slotYear = yearIndex + floor((absolute-1)/365)`,
   and `advanceCompetitorArenaState` steps absolute days, so the slot window and
   arena timestamps cross the 365-day boundary without truncation.

## Status

- Evidence classes: `source-verified` (implementation), `committed-artifact`
  (`tests/unit/engine/enh-competitor-arena-authority.test.ts`,
  `tests/unit/contractmarket-fixes-elevator-slots.test.ts`,
  `tests/perennial-provisional.test.ts`,
  `tests/authority-constants.test.ts`,
  `tests/unit/runner/drivers-scenarios-competitors.test.ts`).
- Runtime probe: not performed.
- Outcome: **functional** (source-verified); runtime determinism remains a
  verification limit (the NP-04 caveat), not an open defect.
