# Findings and fixes

Re-derived from current source on 2026-12-28 for
`prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md`. Evidence class
is `source-verified` for every row; no runtime probe was run.

| Id | Severity | Finding | Status | Fix owner |
|---|---|---|---|---|
| NPC-01 (F109-01) | High | NPC contractor share is published but `bookContractor` ignores it | Open | `src/farmbench/engine/contractor-capacity.ts#bookContractor` |
| NPC-02 | Low | Buyer offers ignore NPC elevator occupancy | Resolved (source-verified) | `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` |
| NPC-03 | Medium | Competitor `standing` is seeded once and never advanced | Open | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorDayEconomics` |
| NPC-04 | Low | Shared-market basis is a projection with no settlement consumer | Open | `src/farmbench/runner/competitors.ts#clearSharedMarket` |
| NPC-05 | Low | `relativeNavEvidence` has no production caller | Open | `src/farmbench/validity/competitors.ts#relativeNavEvidence` |

---

## NPC-01 (High) — F109-01: NPC contractor-capacity contention is not applied at `bookContractor`

**Evidence: source-verified.**

`contractorContext` (`src/farmbench/tools/registry/machinery/hire-contractor.ts`)
returns `{ bookedCrewDays, contractorScore, npcBookedSharePct }`.
`hire-contractor.ts` spreads that object into `bookContractor({...})` on both
the future-window path and the immediate path. However:

- `bookContractor` (`src/farmbench/engine/contractor-capacity.ts`) has no
  `npcBookedSharePct` option, and its internal `contextForWeek` builds
  `{ bookedCrewDays, ...(contractorScore === undefined ? {} : { contractorScore }) }`.
  The spread key is accepted by the object literal and silently dropped.
- The future-window (`bookOnly` / `startDay`) path does enforce the share in a
  pre-check (`contractorAvailableCrewDays(weekQuote, contractorContext(...))`),
  so the same agent sees stricter windows than the immediate path enforces.
- `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` calls
  `bookContractor` with `contractorScore` only (no share at all).
- `src/farmbench/engine/observe-views.ts` contractor quote strips
  (`quoteWeeksFor`, `sprayingWeeks`, `harvestWeeks`, and the scheduled-booking
  row helper) call `contractorAdjustedRemainingPct` with `bookedCrewDays` and
  `contractorScore` only, so observation disagrees with
  `get_contractor_market` / `get_shared_market` / `get_competitors`.
- `runner/competitors.ts#shareArenaCapacity` has one production caller
  (`get_competitors`) while the booking surfaces use the engine's
  `npcContractorSharePct`; two share formulas now coexist.

**Exact fix**

1. Add `readonly npcBookedSharePct?: number;` to the `bookContractor` options in
   `src/farmbench/engine/contractor-capacity.ts`. In `contextForWeek`, forward
   it: `{ bookedCrewDays, ...(contractorScore ...), ...(npcBookedSharePct === undefined ? {} : { npcBookedSharePct }) }`.
2. In `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` pass
   `npcBookedSharePct: npcContractorSharePct(state.competitors, state.contractorCapacityPct ?? 100)`.
3. In `src/farmbench/engine/observe-views.ts` add
   `npcBookedSharePct: npcContractorSharePct(state.competitors, state.contractorCapacityPct ?? 100)`
   to the contractor quote-strip contexts.
4. Delete or delegate `runner/competitors.ts#shareArenaCapacity`'s split
   arithmetic to `npcContractorSharePct` so there is one authority.

**Positive regression (should pass after fix):**
Fixed seed `"npc-share"` with the shipped 4-NPC catalog: immediately request a
`hire_contractor` crew-day count greater than the NPC-scaled available crew-days
but less than the farm-only quote. Expect `CONTRACTOR_UNAVAILABLE` with
`remainingCapacityPct` equal to `get_contractor_market`'s published row.

**Negative regression (must not regress):**
Same request on a state with `competitors` removed (or an empty roster): the
booking succeeds and bills the farm-only capacity quote; the future-window
`bookOnly` quote and the immediate quote report the same
`remainingCapacityPct`.

---

## NPC-02 (Low) — RESOLVED: buyer offers now carry NPC elevator occupancy

**Evidence: source-verified.**

`src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` computes
`competitorBu = competitorQueueBuForDay(state, state.clock.day)` and adds a
distance-weighted `occupancyShare` to each buyer's `queuedBu`, which
`elevatorBuyerAlternatives` converts into `queueWaitHours` and `queueIdleCents`.
`remainingReceivingBu` and `unifiedReceivingQueue` include the same NPC term, so
`get_elevator_matrix`, `settle_elevator`, `haul_load` and `schedule_delivery`
agree. Do not re-report.

---

## NPC-03 (Medium) — competitor `standing` is static

**Evidence: source-verified.**

`competitorOpeningEconomics` seeds `standing = round(50 + noise * 5)` and
`competitorState` copies it into `NpcCompetitorState.standing`. Nothing in
`advanceCompetitorDayEconomics` or `advanceCompetitorArenaOneDay` writes
`standing`; the arena tick updates only `navCents`, `cashCents` and action
dates. `get_competitors` publishes the row, and `validity` never uses it. The
persona goal says "beat their published NAV and standing", but standing cannot
move, so it is a constant attribute rather than a live race.

**Exact fix**

In `src/farmbench/engine/competitor-arena.ts#advanceCompetitorDayEconomics`,
derive a bounded standing delta from the day's return (or from booked custom
work share) and apply it to the competitor row in
`advanceCompetitorArenaOneDay`, keeping it inside `0..100` and reproducing the
same formula in the runner preview (`advanceCompetitorArena`) so differential
proofs still hold; alternatively, if standing is intended to be opening-only,
rename it `openingStanding` in the public row and document it.

**Positive regression:** a fixed-seed arena advanced 365 days changes at least
one competitor's standing and stays within `0..100`.

**Negative regression:** the runner preview `advanceCompetitorArena` and the
engine tick `advanceCompetitorArenaState` produce the same standing for the
same seed/day; a no-op tick leaves standing unchanged.

---

## NPC-04 (Low) — shared-market basis is a projection with no settlement caller

**Evidence: source-verified.**

`src/farmbench/runner/competitors.ts#clearSharedMarket` returns
`projection: true`, `totalNpcSupplyBu`, `localBasisCents` and `priceCents`. Its
only production caller is `get_competitors`, and `market-system.ts` /
`markets.ts` contain no competitor supply term. Thus NPC supply never moves the
realized basis or price; only the read-only clearing report shows a basis
impact. `competitorMarketReturnBps` reads the farm-visible market (one-way
coupling).

**Exact fix**

Either (a) thread the NPC supply effect into the Night market pass in
`src/farmbench/engine/market-system.ts` from `clearSharedMarket`, or (b) publish
the limitation explicitly in the `get_competitors` description and `lat.md`
(`events-markets#Supply shocks and competitors`) that `sharedMarketClearing` is
a projection only and does not set the settlement basis. Do not silently add a
second price write in the read tool.

**Positive regression:** if (a) is chosen, a fixed-seed state with the arena and
one without it settles different basis/price for the same day and the difference
matches `clearSharedMarket(...).localBasisCents`.

**Negative regression:** a read-only `get_competitors` call leaves the state
hash and `market.pricesCents` byte-identical.

---

## NPC-05 (Low) — `relativeNavEvidence` has no production caller

**Evidence: source-verified.**

`src/farmbench/validity/competitors.ts#relativeNavEvidence` is imported only by
`tests/unit/runner/drivers-scenarios-competitors.test.ts`. No season report,
validity gate, or attempt manifest calls it, so the relative-NAV fairness
evidence is never emitted. That satisfies "kept out of the official board" by
omission, but leaves the helper as dead evidence.

**Exact fix**

Either call `relativeNavEvidence(terminalNav, arena)` from the season report
builder / attempt manifest producer (tagged as neighbour/context, never into
the official board), or remove the unused export and its test.

**Positive regression:** a completed season manifest carries a
`relativeNav` evidence block when an arena is present and the official
leaderboard rows are unchanged.

**Negative regression:** `joinBoardViews` on the official board plus any
neighbour evidence throws `MIXED_BOARD_SOURCES` (already implemented in
`season/reports.ts`).

---

## Verification notes

- F109-02 (`DAILY_RETURN_BPS` single authority) is resolved: defined in
  `competitor-arena.ts` and re-exported by `runner/competitors.ts` and
  `validity/competitors.ts`. Not re-reported.
- The live competitor tick is wired in both `dispatcher.ts` and `facade.ts`
  (stage 2). Not re-reported.
- Elevator-slot contention in `competitorQueueBuForDay` is enforced at the
  delivery, haul, matrix and settlement paths (stage 3). Not re-reported.
- Relative NAV never enters the official score (stage 5). Not re-reported.

---

## Implementation status (2026-12-31)

All open findings in this report were implemented and verified against the
current tree. Verification is targeted (`bun test` on the named files and
`bunx biome check` on touched files) plus the source-level anchors below; no
full-repo or golden sweep was run.

| Id | Severity | Status | Files / symbols changed | Test / evidence |
|---|---|---|---|---|
| NPC-01 | High | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts#bookContractor` (already forwarded `npcBookedSharePct`; verified), `src/farmbench/runner/competitors.ts#shareArenaCapacity` (delegates to `npcContractorSharePct`), `src/farmbench/tools/registry/machinery/hire-contractor.ts` (immediate and future `CONTRACTOR_UNAVAILABLE` now publish `remainingCapacityPct`), `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect`, `src/farmbench/engine/observe-views.ts` | New `tests/unit/entity-readiness/npc-competitor-benchmark-farmer.test.ts` (2 tests) — 6 pass / 0 fail; existing `tests/contractor-quote.test.ts` 18 pass / 0 fail |
| NPC-02 | Low | **Resolved (re-verified)** | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`, `#rankHaulDestinations`, `#remainingReceivingBu`, `#unifiedReceivingQueue` (unchanged; verified) | `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` 9 pass / 0 fail (including NO-08 one contractor authority) |
| NPC-03 | Medium | **Implemented and verified** | `src/farmbench/engine/competitor-arena.ts#competitorStandingDelta`, `#advanceCompetitorStanding`, `#advanceCompetitorDayEconomics` (accepts/returns `standing`), `#advanceCompetitorArenaOneDay`; `src/farmbench/runner/competitors.ts#advanceCompetitorArena` (preview parity) | New `npc-competitor-benchmark-farmer.test.ts` (2 tests: 365-day bounded movement + preview/engine/no-op parity); `tests/unit/engine/enh-competitor-arena-authority.test.ts` 15 pass / 0 fail |
| NPC-04 | Low | **Implemented and verified** | `src/farmbench/engine/competitor-arena.ts#npcMarketPressureBpsByCrop` feeds `src/farmbench/engine/market-system.ts#createMarketSystem` → `src/farmbench/engine/markets.ts#stepMarketPrices` (settled close); `src/farmbench/runner/competitors.ts#clearSharedMarket` remains an explicit `projection: true` readout | New `npc-competitor-benchmark-farmer.test.ts` (market close differs with arena, `get_competitors` leaves state hash and prices unchanged); `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` covers the same settled-contract path |
| NPC-05 | Low | **Implemented and verified** | `src/farmbench/runner/competitors.ts#competitorArenaFromState`; `src/farmbench/validity/competitors.ts#relativeNavEvidence` called from `src/farmbench/season/attempt.ts` and stored as `AttemptManifest.relativeNav` (`src/farmbench/season/orchestration.ts`), scored in `SCORED_ATTEMPT_FIELDS` (`src/farmbench/season/manifests.ts`). Never enters a `RunResultRecord` or official leaderboard. | New `npc-competitor-benchmark-farmer.test.ts` live `executeAttempt` test (manifest carries `relativeNav`, farm row present, competitor count matches); `tests/unit/season/manifest-seal.test.ts` 3 pass / 0 fail |

### Intentional behaviour changes

- **NPC-01:** Immediate and future-window `hire_contractor` refusals now include
  `remainingCapacityPct` (the same value `get_contractor_market` publishes).
  `shareArenaCapacity` now derives the farm share as the complement of the
  engine's `npcContractorSharePct` instead of duplicating the split arithmetic.
- **NPC-03:** Competitor `standing` is no longer a static opening attribute: each
  simulated day applies a bounded return-derived delta (clamped to 0..100,
  ±2 points/day). The runner preview and the engine tick compute the same
  standing, and a no-op tick leaves it unchanged.
- **NPC-05:** `AttemptManifest` gains an optional, deterministic `relativeNav`
  evidence block when the run carried an NPC arena. It is context beside the
  official score, not a leaderboard row.

### Unrelated observation (not fixed, out of scope)

`tests/unit/runner/drivers-scenarios-competitors.test.ts` currently fails its
driver-band coverage test (`driver band coverage mismatch: 1 missing` at
`src/farmbench/runner/lifecycle-drivers.ts:708`) and the same file exceeded the
180 s command timeout; the competitor-specific test in that file passed. This
does not touch the NPC-competitor scope.
