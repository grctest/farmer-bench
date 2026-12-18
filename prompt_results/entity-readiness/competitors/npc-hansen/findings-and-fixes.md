# Findings and fixes - `npc-hansen` competitor arena

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1`; opening `standard` (`CANONICAL_OPENING_ID`); horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run. Every finding below is source-verified (or explicitly labelled otherwise). Prior ids NH-01..NH-06 are not reused: NH-01..NH-03 are resolved per the prompt notes and current source, while NH-04/NH-05 remain open and are continued here as NH-16.

## Summary

| Id | Severity | Title | Stage |
|---|---|---|---|
| NH-07 | Critical | NPC elevator bookings saturate every shared slot and block farm receiving | 3 |
| NH-08 | High | Remaining-capacity readouts ignore NPC bookings | 3 |
| NH-09 | High | NPC contractor/labour share is display-only and inconsistent across tools | 3/5 |
| NH-10 | High | Farm slot mirror is increment-only; invariant permits combined overbooking | 3 |
| NH-11 | Medium | NPC capacity NAV adjustment is a constant, post-hoc, dual-basis, opening-inclusive write | 4 |
| NH-12 | Medium | NPC NAV/cash compound daily without bound or cost model | 2 |
| NH-13 | Medium | NPC elevator queue is applied to every receiver and against a 7-day capacity | 3 |
| NH-14 | Medium | Slot `ownerId` misattributes aggregate bookings; NPC capacity share exceeds 100% | 3 |
| NH-15 | Low | Arena skips day 1 | 2 |
| NH-16 | Low | `get_competitors` has no enabling tool/refusal; `SLOT_FULL` recovery is partial | 5 |
| NH-17 | Low | `starting_parcel_ids`/`provenance` unused; all competitors share one parcel | 1 |
| NH-18 | Low | Shadow runner competitor model has no production caller and accepts caller strength | 2 |
| NH-19 | Low | `FarmState.contractorCapacityPct` is never written | 3 |
| NH-20 | Low | Arena header claims competitors never read the farm seed | 1 |

Counts: **Critical 1, High 3, Medium 4, Low 6.**

---

## NH-07 - Critical - NPC elevator bookings saturate every shared slot

**Evidence (source-verified):** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sums `competitorBookedUnits(definition)` over all four catalog rows (`1750 + 1000 + 2750 + 500 = 6000`) and clamps to `ELEVATOR_DAILY_CAPACITY_UNITS` (`5000`). Every one of the seven slots therefore has `bookedUnits = capacityUnits = 5000`. `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` returns `5000` for every day in the rolling window. Both `#scheduleHaulBooking` (lines 676-693) and the `schedule_delivery` entry (lines 1346-1379) test `already + npcBooked + bushels > capacityBu`, and `receivingCapacityBu` for `elevator`/`spot_elevator` is exactly `5000` (committed artifact `src/farmbench/catalog/data/grain-handling/receiving.json`). Hence any positive load is refused at the shared elevator; only a booking for day+7 or later (outside the 7-day window, where the NPC queue is not visible yet) is accepted.

**Exact fix:** in `src/farmbench/engine/competitor-arena.ts#elevatorSlots`, do not aggregate all owners into every slot. Either assign each slot one owner and that owner's booked units (`ownerBookedUnits[index % ownerBookedUnits.length]`) so `bookedUnits` and `ownerId` agree, or keep an aggregate but cap it at a published NPC share strictly below `ELEVATOR_DAILY_CAPACITY_UNITS` (for example `NPC_MAX_ELEVATOR_SHARE_PCT`), and make the same value feed `competitorQueueBuForDay`. Keep the receiving-capacity authority in `logistics.ts#receivingCapacityBu`.

**Regression scenarios:**
- Positive: with seed `1` and the shipped catalog, `schedule_delivery {dest:'spot_elevator', deliveryDay:1, bushels:1000}` returns `OK`, the slot's `farmBookedUnits` rises by 1000, and a later `haul_load` + `settle_elevator` completes.
- Negative: with a synthetic arena whose NPC share is 90% of `5000`, a 600-bu booking is still refused with `SLOT_FULL` (500 bu free), and a 500-bu booking is accepted; with no arena, the same 1000-bu booking is accepted exactly as today.

---

## NH-08 - High - Remaining-capacity readouts ignore NPC bookings

**Evidence (source-verified):** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` subtracts only `bookedDeliveryBu` (farm scheduled), never `competitorQueueBuForDay`. It is used by `#receivingDestinationCapacities`, the `get_elevator_matrix` `remainingCapacityBu` rows (lines 903-931) and the `rankHaulDestinations` channel filter (line 476). Under the shipped catalog the matrix therefore advertises `5000` bu free at `spot_elevator` on a day when `schedule_delivery` refuses any load, and `rankHaulDestinations` can rank a receiver the booking gate will reject.

**Exact fix:** in `src/farmbench/tools/registry/logistics.ts`, introduce one `availableReceivingBu(state, dest, catalog, day)` helper that subtracts both `bookedDeliveryBu` and `competitorQueueBuForDay(state, day)`, and use it in `#remainingReceivingBu`, `#receivingDestinationCapacities`, `#rankHaulDestinations` and both booking gates so the read and the gate cannot disagree.

**Regression scenarios:**
- Positive: at seed `1` with the arena present, `get_elevator_matrix` reports `remainingCapacityBu = 5000 - npcBookedBu - farmBookedBu` for each destination and matches the `SLOT_FULL` data of the corresponding `schedule_delivery`.
- Negative: with no arena, the matrix reports `5000` and a 5000-bu booking succeeds; with a receiver at 4950/5000 farm-booked, the matrix reports 50 and refuses 51 while accepting 50.

---

## NH-09 - High - NPC contractor/labour share is display-only and inconsistent across tools

**Evidence (source-verified):** `src/farmbench/runner/competitors.ts#shareArenaCapacity` computes `farmContractorSharePct = 100/(100+120) = 45.45%`. It is applied only in `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (lines 2985-2988, 3054) to the displayed `remainingCapacityPct`. `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` publishes the unscaled `contractorAdjustedRemainingPct`, and `src/farmbench/engine/contractor-capacity.ts#bookContractor` never reads the arena at all, so a farm can book the full seeded pool while the competitors tool says 45% is available. `get_competitors` also uses `state.contractorCapacityPct ?? 100`, a field with no writer (NH-19). The NPC `labourCrew` is likewise display-only: `capacityResourcesForState` derives crew from farm payroll only.

**Exact fix:** pick one authority. To make the share bind, thread the arena share into `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`/`#bookContractor` (and `#contractorAvailableCrewDays`), then let every caller read the same quote. If the share is intentionally advisory, remove the scaling from `advanced-systems.ts#competitorsTool` and label `npcContractorCapacityPct` as advisory in the result. Do not leave two values for one week.

**Regression scenarios:**
- Positive: with the arena present, `get_machinery_status`, `get_contractor_market`, `get_competitors` and `get_shared_market` report the same `remainingCapacityPct` for the same service/week, and `bookContractor` for more crew-days than the share-adjusted capacity returns `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek`.
- Negative: with no arena the share is 100% and bookings are unchanged; high contractor standing still cannot exceed the physically free crew-days.

---

## NH-10 - High - Farm slot mirror is increment-only; invariant permits combined overbooking

**Evidence (source-verified):** `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` is the only writer of `farmBookedUnits` (called from `#scheduleHaulBooking` and `schedule_delivery`). `src/farmbench/engine/crop-haul.ts` removes the fulfilled delivery booking and `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` removes a missed one, but neither releases the slot. `src/farmbench/engine/competitor-arena.ts#elevatorSlots` only preserves `prior.farmBookedUnits`. `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` checks `bookedUnits <= capacityUnits` and `farmBookedUnits <= capacityUnits` separately, so a slot can hold `5000 + 5000`. A booking made for a day outside the 7-day window writes no slot at all (`withFarmSlotReservation` finds no matching id), so the reservation is silently dropped.

**Exact fix:** in `src/farmbench/engine/competitor-arena.ts#elevatorSlots`, derive `farmBookedUnits` from the live `state.scheduled` delivery items for that day/year (pass the state or the schedule into the helper) instead of carrying a stored counter; alternatively release it in `crop-haul.ts` and `applyDeliveryWindowMisses`. Add the combined bound `bookedUnits + farmBookedUnits <= capacityUnits` to `assertCompetitors`.

**Regression scenarios:**
- Positive: book 100 bu on day 3, then cancel or miss the delivery; after one arena refresh `farmBookedUnits` is `0`. Book 5000 bu on day 3 and 1 bu on day 4: the invariant accepts both. Trying to book 5000 bu on day 3 and another 1 bu on day 3 after the NPC is at 5000 is refused.
- Negative: a live reservation still survives the daily refresh (the existing committed expectation), and the sum of NPC + farm bookings never exceeds `capacityUnits`.

---

## NH-11 - Medium - NPC capacity NAV adjustment is a constant, post-hoc, dual-basis, opening-inclusive write

**Evidence (source-verified):** `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` computes `bps = round(occupancy x NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY)`; occupancy is always `1` (stage 3), so `bps = 20`. `#withNpcCapacityAdjustment` adds the cents to `environmentalQuality` and `total` after `computeNav`/`forcedLiquidationBreakdown` have applied `FORCED_LIQUIDATION_HAIRCUTS` (where `environmentalQuality` is `0`). `#scoreFarmRun` computes the opening adjustment from the opening holding total and applies it to both opening bases, then computes the terminal adjustment from the selected terminal basis and applies it to both terminal bases. `computeNav`, `computeDetailedNav`, `get_nav_breakdown` and `NAV_BUCKET_PRODUCERS` do not know it.

**Exact fix:** in `src/farmbench/engine/scoring.ts`, either (a) add a named `npcCapacityNavAdjustmentCents` optional `NavBreakdown` bucket with `NAV_BUCKET_PRODUCERS`/`NAV_BUCKET_BASES` entries and compute it per basis from that basis's own total, or (b) price an absolute opportunity cost per booked day. Apply it only to the terminal state (opening is the start-of-run mark) unless a documented reason says otherwise, and keep the no-arena early return.

**Regression scenarios:**
- Positive: `get_nav_breakdown` for an arena run shows the bucket and `computeNav(state).total - scoreFarmRun(state,state).terminal.total` equals it; `opening.total` equals `computeNav(openingState).total`.
- Negative: a no-arena run's hashes and totals are byte-identical to today; the adjustment magnitude never exceeds 20 bps of NAV.

---

## NH-12 - Medium - NPC NAV/cash compound daily without bound or cost model

**Evidence (source-verified):** `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` applies `returnBps = round(daily + customWorkBps + capacityBps + phaseNoise)` with `capacityBps = min(20, crew + machines + crops)` and `customWorkBps = round(bookedUnits/5000 x 20)`. For `npc-hansen` at seed `1`: `2 + 7 + 12 = 21` bps/day mean, about `2.15x` per year (source-derived), with no cost, no land limit and no cap. `relativeNavRanking` then compares the farm to these compounding marks.

**Exact fix:** in `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`, bound the annual return with a published constant (for example a `COMPETITOR_MAX_ANNUAL_RETURN_BPS` clamp) and/or derive the daily return from a cost-bearing margin rather than a free `capacityBps` sum; keep the jitter zero-mean.

**Regression scenarios:**
- Positive: after a 365-day fixed-seed run, `npc-hansen.navCents` stays inside the published band around its opening mark, and the path is still deterministic for the seed.
- Negative: a zero-return arena stays flat, the ordering of `relativeNavRanking` is stable, and no NPC value enters farm cash or the leaderboard.

---

## NH-13 - Medium - NPC elevator queue applied to every receiver and against a 7-day capacity

**Evidence (source-verified):** `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` filters only on `slot.day`, never on destination, and its callers subtract the same `5000` from `processor` (8000), `coop_contract` (6000), `feed_mill` (6000), `food_hub` (4000) and `direct_csa` (2000), and add it to every buyer's queue estimate in `#rankHaulDestinations`. `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` sums the seven slots into `elevatorCapacityUnits` (35,000), which `advanced-systems.ts#competitorsTool` passes as one day's capacity to `#clearSharedMarket`.

**Exact fix:** in `src/farmbench/engine/competitor-arena.ts#elevatorSlots`, store the receiving key/destination the slot belongs to (the arena's `sharedMarketId` is not a receiving key) and in `logistics.ts#competitorQueueBuForDay` filter by both day and destination; use one slot-day (`5000`) for shared-market clearing.

**Regression scenarios:**
- Positive: with the arena present, `schedule_delivery {dest:'processor', bushels:5000}` is accepted (8000 capacity, no elevator slot), while `{dest:'spot_elevator', bushels:1000}` is refused.
- Negative: a farm booking of 5000 at `spot_elevator` still refuses a 1-bu booking (the real shared elevator gate remains), and `direct_csa` still refuses above its own band.

---

## NH-14 - Medium - Slot `ownerId` misattributes aggregate bookings; NPC capacity share exceeds 100%

**Evidence (source-verified):** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sets `bookedUnits` to the sum over all owners but `ownerId` to `ownerBookedUnits[index % length]`, so a slot labelled `npc-hansen` carries `npc-prairie`'s units too. `#competitorArenaSummary` sums `contractorCapacityPct` to `120` and computes `bookedUnitsByOwner` shares against the 6,000 declared total, not the 5,000 slot. The aggregate custom-work term is `24` bps, above the "at full capacity" 20 bps.

**Exact fix:** in `#elevatorSlots`, keep one owner per slot (or set `ownerId: 'npc-aggregate'` when summing); in `#competitorArenaSummary`, cap the published `npcContractorCapacityPct` at 100 and compute shares against the actual slot booked units.

**Regression scenarios:**
- Positive: every slot's `ownerId` owns exactly the units it labels (or is `npc-aggregate`), and `bookedUnitsByOwner` shares sum to the slot occupancy.
- Negative: all four competitor ids are still represented across the seven-slot window, and `npcContractorCapacityPct` never exceeds 100.

---

## NH-15 - Low - Arena skips day 1

**Evidence (source-verified):** `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` stamps `lastUpdateDay: 1`, and `#advanceCompetitorArenaState` returns early when `lastUpdateDay === completedClock.day`; the first completed clock day is day 1, so all four day-1 phase transitions are no-ops and the first advance is on day 2.

**Exact fix:** in `#createCompetitorArenaState`, stamp `lastUpdateYearIndex: -1`/`lastUpdateDay: 0` (or omit the pair) so the first completed day advances, while keeping the guard.

**Regression scenarios:**
- Positive: after one `end_phase` on day 1, `lastUpdateDay` is `1` and the NPC NAV has moved one daily step.
- Negative: a second `end_phase` on the same day does not move it again (idempotency).

---

## NH-16 - Low - `get_competitors` has no enabling tool/refusal; `SLOT_FULL` recovery is partial

**Evidence (source-verified):** `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` is read-only and returns no `enablingTool`; it does not even include the elevator slots. `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` returns `SLOT_FULL` without `nextAvailableDay` or an enabling tool (the `schedule_delivery` entry does include `nextAvailableDay`). Under the shipped arena, the next-available scan can only find day+7.

**Exact fix:** add `enablingTool: 'schedule_delivery'` (and `alternativeTools: ['get_elevator_slots', 'get_elevator_matrix']`) to the capacity/elevator rows in `competitorsTool`, and mirror `schedule_delivery`'s `nextAvailableDay` scan in `#scheduleHaulBooking`.

**Regression scenarios:**
- Positive: a full queue names the booking tool and a bookable day; `scheduleHaulBooking`'s `SLOT_FULL` carries `nextAvailableDay`.
- Negative: an empty arena shows no enabling hint and no refusal.

---

## NH-17 - Low - `starting_parcel_ids`/`provenance` unused; all competitors share one parcel

**Evidence (source-verified + committed-artifact):** `src/farmbench/catalog/loader.ts#assertCompetitorReferences` resolves `starting_parcel_ids` against the parcel catalog, but no engine/runner code reads them afterwards (`NpcCompetitorState` has no parcel field). All four rows in `competitors.json` name `hill_quarter_160` (160 ac) while declaring 640/180/1120/60 acres. `provenance` is schema-required but not consumed.

**Exact fix:** either consume `starting_parcel_ids` in `competitorState`/arena acreage (and require unique parcels across competitors), or remove the field from `CompetitorDefinitionSchema` and the bundle check; give each competitor a coherent parcel/acreage story.

**Regression scenarios:**
- Positive: if the field stays, every competitor resolves to a distinct parcel whose acres match (or bound) its declared acres; if it is removed, the catalog still loads and the arena is unchanged.
- Negative: an unknown parcel id still fails catalog load, and `hill_quarter_160` remains resolvable for any other catalog user.

---

## NH-18 - Low - Shadow runner competitor model has no production caller and accepts caller strength

**Evidence (source-verified):** `src/farmbench/runner/competitors.ts#createCompetitorArena` and `#advanceCompetitorArena` (which takes `priceStrengthPct`) are exported but have no caller in `src/`; `validity/competitors.ts` re-exports them and only uses `relativeNavRanking`. The live mover is `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`, which has no caller-supplied strength.

**Exact fix:** delete the shadow arena/advance pair (or make it a thin adapter over the engine arena) and keep one competitor model; if kept for tests, mark it test-only and remove it from the public/validity surface.

**Regression scenarios:**
- Positive: the runner arena's NAV after N days equals the engine arena's NAV for the same catalog/seed/day, or the shadow model no longer exists.
- Negative: `advanceCompetitorArenaState` remains the only live mover and no tool accepts a caller price strength.

---

## NH-19 - Low - `FarmState.contractorCapacityPct` is never written

**Evidence (source-verified):** the only reads are `src/farmbench/tools/registry/advanced-systems.ts` (default 100), `src/farmbench/engine/shop.ts` (clamped default), `src/farmbench/engine/market-system.ts` (exhaustion notice) and the invariant; no code assigns it. The `CONTRACTOR_UNAVAILABLE` notice is therefore unreachable.

**Exact fix:** write it at opening from a real authority (run config or arena share) in `src/farmbench/engine/facade.ts#createRun`, or remove the field and the notice.

**Regression scenarios:**
- Positive: an opening state carries a value derived from the arena share, and exhausting it emits the notice.
- Negative: absent state still defaults to 100 and no tool rejects because of the field.

---

## NH-20 - Low - Arena header claims competitors never read the farm seed

**Evidence (source-verified):** the header of `src/farmbench/engine/competitor-arena.ts` says competitors "never read the farm seed or private state", but `#competitorOpeningEconomics` keys `competitorJitter` on `${seed}:${definition.id}`. The use is deterministic jitter, not state leakage, but the comment is false as written.

**Exact fix:** either change the header to "reads the run seed only for deterministic jitter, never farm state" or derive the jitter from the catalog/arena id alone; no behaviour change is needed if the seed-derived jitter is intended.

**Regression scenarios:**
- Positive: the documented statement matches the code path (a comment/contract check or a test that the function accepts no farm state).
- Negative: changing the seed still changes only the jitter, never a farm-private value or another competitor's state.
