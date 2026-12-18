# Stage 3 - Tick advancement

Fixed config: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is not re-probed.

Question: does `advanceCompetitorArenaState` move booked units and market pressure once per tick with no duplicate bookings?

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `createCompetitorSystem` and `advanceCompetitorArenaState` exported from `src/farmbench/engine/competitor-arena.ts`; the `competitors` slot is in `CANONICAL_SYSTEM_ORDER` | source-verified | pass |
| Reachable | `endPhase`/`createSession` pass `competitors: createCompetitorSystem(run.catalog.competitors)` whenever the catalog has competitors (always in the bundled catalog); `runTick` runs it in canonical order | source-verified | pass |
| Executed | `advanceCompetitorArenaState` maps every arena competitor and writes NAV, cash, `lastActionDay`; `runTick` supplies `completedClock` (pre-advance clock) | source-verified | pass |
| Effective | Booked units are recomputed, not moved: every slot is `min(5000, 6000) = 5000`; no market-pressure state exists to move | source-verified | **fail** |
| Observable | `get_competitors` publishes `lastUpdateDay` and rows; `get_elevator_slots` publishes the window | source-verified | pass |
| Settled and durable | Re-running on the same `completedClock` returns the same state object; arena is persisted in the state snapshot and revalidated by `assertCompetitors` | source-verified | pass |
| Repeatable | All inputs are catalog + clock + canonical hash; no RNG stream and no farm state | source-verified | pass |

## Full trace

| Step | Public surface | Catalog row | Handler / symbol | Engine mutation | Observation | Ledger / NAV effect | Evidence class |
|---|---|---|---|---|---|---|---|
| Registration | run open | all rows | `src/farmbench/runner/dispatcher.ts#createSession` and `src/farmbench/engine/facade.ts#endPhase` -> `createCompetitorSystem` | installs tick hook | `expectedSystems` includes `competitors` | none | source-verified |
| Clock | `end_phase` / `end_day` | - | `src/farmbench/engine/tick.ts#runTick` | `completedClock = state.clock` (pre-advance), then `clock = advancePhase` | observation clock | - | source-verified |
| Advance | `end_phase` | all rows | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` | guards `lastUpdateYearIndex/Day === completedClock`; else rewrites `competitors[].navCents/cashCents/lastAction*`, `elevatorSlots`, `lastUpdate*` | `get_competitors.lastUpdateDay` | farm ledger: none; farm NAV: only through slot occupancy (stage 4) | source-verified |
| Return (`npc-orchard`) | - | `npc-orchard` | `advanceCompetitorArenaState` | `returnBps = round(3 + 4 + 7 + phaseNoise)` = 12..16 | none | arena NAV only | source-verified |
| Idempotence | `end_phase` x4 | - | same | same clock -> early return of the identical object (committed test asserts `toBe(first)`) | none | none | source-verified + committed test (not run) |

## Source-derived arithmetic

For `npc-orchard` (balanced, 20% contractor, crew 2, 3 machines, 2 crops):

- `daily = DAILY_RETURN_BPS.balanced = 3`
- `customWorkBps = round(round(5000*20/100) / 5000 * 20) = round(1000/5000*20) = 4`
- `capacityBps = min(20, 2 + 3 + 2) = 7`
- `phaseNoise = round(competitorJitter('central-iowa-shared-arena:npc-orchard:<year>:<day>') * 2) ∈ {-2..2}`
- total = **12..16 bps/day**, `nav *= 1 + bps/10000`, `cash *= 1 + bps/20000`.

Over 365 days: `1.0012^365 ≈ 1.549` to `1.0016^365 ≈ 1.792` (**+55% to +79%**), with no downside branch. The same computation for the other rows gives `npc-hansen` 19..23, `npc-prairie` 30..34, `npc-willow` 7..11 bps/day - all strictly positive.

## Notes

- **One advance per day, not per phase.** The guard compares only `yearIndex` and `day`, so the first tick of a day advances and the other three phases return the state unchanged. In a normal run the first advance is at the end of morning of day 2 (day 1 is a no-op because the arena opens stamped day 1). Because `runTick` runs on every phase including sleep cascades, no day is skipped in normal play.
- **Booked units do not move.** `elevatorSlots` re-derives each slot from the catalog: `bookedUnits = min(ELEVATOR_DAILY_CAPACITY_UNITS, Σ competitorBookedUnits) = min(5000, 1750+1000+2750+500) = 5000`. The orchard's 1,000 units are inside that cap; removing the orchard leaves Σ = 5000 and the same booked figure. The window slides, the numbers do not (NO-07).
- **No market pressure exists in the tick.** Nothing in the market system reads `state.competitors`; `clearSharedMarket` is a pure projection called only from `get_competitors` (NO-09). The engine tick therefore does not move market pressure at all.
- **No duplicate bookings.** Slots are rebuilt from the catalog every refresh rather than accumulated, and the same-clock guard prevents a second daily return. This gate passes, but it passes by construction because nothing accumulates.

**Verdict: Partially functional.** Execution, determinism, idempotence and durability pass; the "moves booked units and market pressure" gate fails.
