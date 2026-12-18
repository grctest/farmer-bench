# Stage 4 — Shared contention

**Question:** does `shareArenaCapacity` make the prairie's contractor and
elevator use genuinely scarce for the agent, with a visible enabling
alternative, and does the shared basis move?

**Verdict: Partially functional.** Elevator contention is real but saturated and
lead-time dependent; contractor and market-basis contention are advisory-only.

**Audit record:** seed `npc-prairie-audit-2026`, ruleset `realism_v1`, canonical
`standard` opening (day 1, year 0), 365-day horizon. All arithmetic below is
seed-independent.

## Evidence matrix

| Gate | Catalog row / input | Arena handler | Engine mutation | Observation | Ledger / NAV effect | Exact symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|
| Exposed | 55% share, 1,120 acres | `shareArenaCapacity`, `clearSharedMarket`, `elevatorSlots` | none | `get_competitors` data | −20 bps NAV (scoring) | `src/farmbench/runner/competitors.ts#shareArenaCapacity`; `#clearSharedMarket`; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` | source-verified | Pass |
| Reachable | `get_competitors` tool | handler calls all three | none | tool output | NAV via `scoreFarmRun` | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (2979–3010) | source-verified | Pass |
| Executed | arena rows | contractor share = 100/(100+120) = **45.45%**; NPC supply = 2,000 ac × 0.12 = **240 bu/day**; elevator booked **5,000/day** | none | rows published | none posted | `#shareArenaCapacity` (223–257); `#clearSharedMarket` (162–205) | source-verified | Pass |
| Effective (contractor) | 55% | share used only to scale the display `remainingCapacityPct` by 45.45% | `hire_contractor` → `bookContractor` never reads the arena | display only | none | `hire-contractor.ts#hireContractorToolEntry`; `src/farmbench/engine/contractor-capacity.ts#bookContractor` | source-verified | **Fail** (NP-01) |
| Effective (shared basis) | 240 bu NPC supply | `localBasisCents` published in `sharedMarketClearing` | no sale path reads it | display only | none | `#clearSharedMarket`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` | source-verified | **Fail** (NP-02) |
| Effective (elevator) | 5,000 cap | NPC 5,000/day fills every day in the window | `schedule_delivery`/`scheduleHaulBooking` refuse; `haul_load` accepts a pre-booked load | `SLOT_FULL` with `nextAvailableDay` | queue idle cost (zero in practice) | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (676–693); `#competitorQueueBuForDay` | source-verified | Partial (NP-03, NP-04) |
| Observable / recoverable | capacity bands | `get_elevator_matrix` lists destinations | none | matrix says 5,000 bu free at `elevator` while booking refuses 1 bu | none | `#remainingReceivingBu` (151–166); `#receivingDestinationCapacities` (174–189) | source-verified | **Fail** (NP-07) |
| Settled | persisted slots | 7-day window rebuilt each tick | farm mirror preserved by id only inside the window | per-day rows | none | `#elevatorSlots`; `#withFarmSlotReservation` (300–321) | source-verified | Partial (NP-08) |
| Repeatable / bounded | cap 5,000 | aggregate clamped to cap; no farm floor | cannot book inside the window | `nextAvailableDay` points past the window | NAV −20 bps constant | `#elevatorSlots` (121–124) | source-verified | **Fail** (NP-03) |

## Full trace

### A. Contractor pool

1. The catalog row declares `contractor_capacity_pct: 55`.
2. `shareArenaCapacity` sums the four NPC shares (35+20+55+10 = **120**) and the
   farm's `baseContractorCapacityPct` (`state.contractorCapacityPct ?? 100`).
   Farm share = `100 / 220` = **45.45%** (prairie alone would be `100/155` =
   64.52%; without prairie `100/165` = 60.61%).
3. `get_competitors` multiplies each service's real remaining capacity by
   `contractorSharePct / 100` (`advanced-systems.ts`, 3049–3055), so the tool
   shows ~45% of the capacity the hire path will actually quote.
4. `hire_contractor` (`hire-contractor.ts`) calls
   `contractorWeekQuote` + `contractorContext` + `bookContractor`. Neither the
   tool nor `contractor-capacity.ts` imports or receives the arena share. The
   NPC share is therefore a label on a readout, not a drawdown: the agent can
   book the same crew-days it could book with no NPCs.
5. `state.contractorCapacityPct` is a persisted seam with **no production
   writer** (grep over `src`); it is always `undefined` → 100 in a standard run.
   `get_shared_market` publishes the unscaled quote while `get_competitors`
   publishes the scaled one (NP-06, NP-14).

### B. Shared market basis

1. `clearSharedMarket` derives NPC supply from arena acres
   (`2,000 × 0.12 = 240 bu/day`), adds the farm's bushel supply, and returns a
   negative `localBasisCents` capped at 5%.
2. Its only production caller is `get_competitors`. No sale, haul, contract or
   elevator path reads `localBasisCents`, `priceCents` or `farmSharePct`
   (grep: only `runner/competitors.ts`, `advanced-systems.ts`, and a duplicated
   formula in `validity/exploits.ts#npcCompetitionCheck`).
3. Consequence: the prairie's 1,120 acres move no price the agent transacts at.
   The "shared basis" is a dashboard number.

### C. Elevator slots

1. `elevatorSlots` books per slot:
   `min(5,000, 1,750 + 1,000 + 2,750 + 500) = 5,000` of 5,000 capacity.
   The clamp discards 1,000 declared units; the prairie's marginal contribution
   given all four is 5,000 − 3,250 = **1,750**, not its declared 2,750.
2. `competitorQueueBuForDay(state, day)` sums the matching slot: **5,000**.
   Receiving keys and caps (`grain-handling/receiving.json`): elevator 5,000,
   spot_elevator 5,000, coop_contract 6,000, processor 8,000, feed_mill 6,000,
   food_hub 4,000, direct_csa 2,000.
3. `schedule_delivery` / `scheduleHaulBooking` require
   `farmBooked + npcBooked + bushels ≤ cap`. Inside the 7-day window, during
   receiving hours, this refuses **any** positive load at `elevator` and
   `spot_elevator`, and fully blocks `food_hub` and `direct_csa`; it allows
   ≤1,000 bu at the 6,000-bu keys and ≤3,000 at the processor.
   `nextAvailableDay` scans 8 days and finds a day beyond the window where
   `npcBooked` reads 0.
4. Outside the window there is no slot row, so `npcBooked = 0` and a booking for
   day+8+ succeeds. When that day arrives, the slot is rebuilt at 5,000 and the
   farm booking is added on top (sum 5,000 + farm > cap). `haul_load` only
   checks the farm's own booking, never NPC occupancy, so the load proceeds.
   The booking gate and the haul path therefore disagree about the same day
   (NP-04).
5. `unifiedReceivingQueue(state, dest, bushels, bushels)` passes
   `consumedBu = offeredBu`. With 5,000 NPC bu the queue after consuming equals
   the NPC total, the day's unloading capacity is 500 bu/h × 10 h = 5,000 bu, and
   the reported wait is 0 hours; the load is reported as `deferredBu` but no
   idle cost is charged and the haul still completes. By contrast the ranking
   path (`rankHaulDestinations`, lines 479–519) feeds
   `queuedBu = farmBooked + competitorBu/(1+km/18)` into
   `elevatorBuyerAlternatives`, so the *quoted* net revenue can carry an idle
   cost the realized haul never posts. Both are reports, but they disagree.
6. Read paths disagree: the booking gate subtracts farm+NPC;
   `get_elevator_slots` subtracts NPC only; the observation slice subtracts
   NPC+farm; `get_elevator_matrix`'s `remainingReceivingBu` subtracts farm only.
   The matrix can advertise 5,000 bu free while a 1-bu booking is refused
   (NP-07).

### D. NAV adjustment

1. `scoreFarmRun` calls `npcCapacityNavAdjustmentCents(state, navTotal)` for the
   opening holding mark and the terminal selected basis.
2. Occupancy = `min(1, Σ booked / Σ capacity)` over the seven slots =
   `35,000 / 35,000 = 1` → `bps = 20` → `−round(NAV × 20 / 10,000)` =
   **−0.2% of NAV** (≈70,221 cents at the committed reference opening NAV of
   35,110,638 cents; that artifact is dated and this is an arithmetic
   illustration, not current evidence).
3. Without the prairie row the occupancy is 65% → −13 bps. The clamp makes the
   adjustment a constant for the whole run and removes any per-competitor
   differentiation (NP-10).
4. `navFor`, the observation and `relativeNavRanking` all use unadjusted
   `computeNav`, so the NAV the agent sees is 0.2% above the NAV that is scored.

## Findings in this stage

- **NP-01 (High):** contractor sharing is advisory-only.
- **NP-02 (High):** shared market basis is advisory-only.
- **NP-03 (High):** clamped NPC total saturates every elevator day.
- **NP-04 (High):** 7-day-window lead-time artifact; no haul re-check.
- **NP-07 (Medium):** four inconsistent receiving-capacity read paths.
- **NP-08 (Medium):** `scheduleHaulBooking` does not mirror farm slot reservations.
- **NP-10 (Medium):** NAV adjustment saturates and diverges from published NAV.

## Limits

No tool call, dispatcher round or engine tick was executed. The refusals above
are proved by source arithmetic from the catalog values; a runtime check could
confirm the exact `SLOT_FULL` payload but is not authorized here.
