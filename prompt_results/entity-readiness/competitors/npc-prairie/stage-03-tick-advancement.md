# Stage 3 — Tick advancement

**Question:** does `advanceCompetitorArenaState` book units and update pressure
once per tick, with no duplicate bookings?

**Verdict: Partially functional.** Idempotency, determinism and non-negative
capacity pass. Owner attribution and the signed-return model fail.

**Audit record:** seed `npc-prairie-audit-2026`, ruleset `realism_v1`, canonical
`standard` opening, 365-day / 1,460-tick horizon. The tick itself reads no seed;
the scenario clock is year 0 day 1 morning.

## Evidence matrix

| Gate | Catalog row / input | Arena handler | Engine mutation | Observation | Ledger / NAV effect | Exact symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|
| Exposed | four definitions | `createCompetitorSystem(catalog)` → `advanceCompetitorArenaState` | one `TickSystem` named `competitors` | `get_elevator_slots`, `get_competitors`, observation `slices.elevator` | NAV adjustment later | `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | source-verified | Pass |
| Reachable | canonical tick set | installed by `createSession` and `endPhase` | runs in slot 13 of `CANONICAL_SYSTEM_ORDER` | every phase tick | none | `src/farmbench/runner/dispatcher.ts#createSession` (450–454); `src/farmbench/engine/facade.ts#endPhase` (304–319); `src/farmbench/engine/systems.ts#createStandardSystems` (201–203) | source-verified | Pass |
| Executed once | completed clock | guard: if `lastUpdateYearIndex/Day === completedClock`, return the same state object | NAV/cash updated, slots rebuilt | `lastUpdateDay` advances | none directly | `advanceCompetitorArenaState` (lines 276–281) | source-verified; committed-artifact test `enh-competitor-arena-authority.test.ts#advancement is deterministic and idempotent` | Pass |
| Effective | `DAILY_RETURN_BPS` 2/3/5 | `returnBps = daily + customWorkBps + capacityBps + round(noise·2)` | row NAV/cash compound | row NAV rises | none on farm ledger | `advanceCompetitorArenaState` (lines 282–318) | source-verified | Partial (no downside; see NP-09) |
| Observable | row fields | summary | none | row + slots published | none | `#publicCompetitorRows`; `#competitorArenaSummary` | source-verified | Partial (ownerId; NP-05) |
| Settled | persisted arena | idempotent clock guard | slots replaced, not appended | year boundary wraps | none | `#elevatorSlots` (lines 100–150) | source-verified | Pass (7-day window; NP-04) |
| Repeatable | catalog + arena | canonical-hash noise, no RNG state | pure for a given arena+clock | same output | none | `#competitorJitter` | source-verified | Pass |
| No duplicate bookings | four definitions | `bookedUnits` is recomputed from the catalog each tick, never added to | one value per slot id | one slot per day | none | `#elevatorSlots` (lines 116–124) | source-verified | Pass |
| No negative capacity | 5,000 cap | `capacityUnits` fixed; `bookedUnits` clamped to cap | `farmBookedUnits` clamped to cap | available shown as `max(0, …)` | none | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` (710–747) | source-verified | Pass for each field; sum can exceed the cap (NP-04) |

## Full trace

1. **Run open.** `createRun` seeds the arena (stage 1/2). Opening stamps are
   `lastUpdateYearIndex: 0`, `lastUpdateDay: 1` and seven slots for days 1–7.
2. **Tick assembly.** `createSession` builds `StandardSystemOptions` with
   `competitors: createCompetitorSystem(catalog.competitors)` when the catalog
   has the table; `standardSystemNames` includes `competitors`; `runTick` asserts
   the set matches and calls it in canonical order after `supplyShocks`, before
   `finance`.
3. **Clock semantics.** `runTick` advances the clock first and passes the
   pre-advance clock as `completedClock`; the competitor system prices the phase
   that just closed. At day 1 all four phases are no-ops because the opening
   stamp is day 1. From day 2's first phase the arena advances once, then no-ops
   until the next day.
4. **Engine mutation.** For each competitor:
   - `behaviour` from the definition (`aggressive` for prairie);
   - `daily = DAILY_RETURN_BPS[behaviour]` = 5;
   - `capacityUnits = competitorBookedUnits(definition)` = `round(5000 × 55/100)` = 2,750;
   - `customWorkBps = round(2750/5000 × 20)` = 11;
   - `capacityBps = min(20, crew + machines + crops)` = `min(20, 5+9+2)` = 16;
   - `phaseNoise = competitorJitter("central-iowa-shared-arena:npc-prairie:Y:D") × 2 ∈ [−2, 2)`;
   - `returnBps = round(5 + 11 + 16 + phaseNoise)` = **32 ± 2 bps/day** (30–34).
   NAV multiplies by `1 + returnBps/10,000`; cash by half that; both floor at 0.
   For comparison: Hansen 21 ± 2, Orchard 14 ± 2, Willow 9 ± 2. The prairie row
   is the fastest grower and no NPC can ever have a negative return: the
   smallest possible daily return is 7 bps (Willow: 2 + 2 + 5 − 2), because the
   non-noise terms dominate the ±2 noise.
5. **Slots.** `elevatorSlots(catalog, completedClock.yearIndex, completedClock.day,
   previous)` rebuilds seven slots. Per day: `bookedUnits = min(5000, 1750+1000+2750+500) = 5,000`.
   `farmBookedUnits` is copied by slot id from the previous array (bounded 0…capacity);
   `ownerId` is assigned from `ownerBookedUnits[index % 4]` (hansen, orchard,
   prairie, willow, hansen, orchard, prairie).
6. **Observation.** `get_elevator_slots` (`foundation.ts#elevatorSlotReport`) reports
   `capacityUnits 35000`, `bookedUnits 35000`, `availableUnits 0` for the week;
   the observation slice reports per-day rows with `ownerId`.
7. **Ledger / NAV.** The tick posts nothing to the farm ledger. Its NAV effect on
   the farm arrives later through `scoreFarmRun`'s occupancy adjustment
   (stage 4, NP-10). The NPC NAV is display context only.
8. **Idempotency evidence.** `tests/unit/engine/enh-competitor-arena-authority.test.ts`
   (lines 80–90) asserts a repeated advance at the same completed clock returns
   the identical arena and then the identical state object. That is a committed
   expectation, not a run in this audit.

## Findings in this stage

- **NP-05 (Medium):** `elevatorSlots` sets `ownerId` from the slot index while
  `bookedUnits` is the aggregate of all four NPCs; the same calendar day changes
  owner as the window slides, and `farm` is never named even when
  `farmBookedUnits > 0`.
- **NP-09 (Medium):** the live return formula is a one-way ratchet: every term
  is non-negative except a ±2 bps noise, so no NPC can lose NAV on any day. The
  runner's `advanceCompetitorArena` (price strength ±100, volatile multiplier)
  has no production caller despite being the function `lat.md/runner-internals.md`
  describes as the advance.
- **NP-10 (Medium):** the occupancy adjustment derived from these slots
  saturates at −20 bps.

## Limits

Tick determinism is derived from source (pure function of arena + completed
clock, no RNG state), not runtime-probed. This preserves the earlier report's
tick-determinism caveat (its NP-04): no fixed-seed tick trace was executed in
this audit.
