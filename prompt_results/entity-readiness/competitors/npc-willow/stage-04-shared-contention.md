# Stage 4 - Shared contention

Entity: `npc-willow` (Willow Creek Apiary). Fixed configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence basis: source-first read; nothing here is `runtime-probed`.

**Question.** `clearSharedMarket` and `shareArenaCapacity` apply its small but nonzero pressure to the agent's arena.

Prior resolved findings are acknowledged and not re-reported: the runner capacity/basis/relative-NAV helpers are now published on the live `get_competitors` path (NW-02/NW-03 as specified), and `elevatorSlots` now sums every catalog row with per-owner booked units (the single-owner/zero-occupancy findings NH-02/NO-04/NP-04). The findings below are about whether publication equals contention, and about the consequence of the pooled sum.

## Evidence matrix

| Gate / claim | Exact symbol or path | Class | Verdict |
|---|---|---|---|
| Elevator slots exist at run open | `src/farmbench/engine/competitor-arena.ts#elevatorSlots` lines 110-150, called at line 165 | source-verified | pass |
| All four owners contribute booked units | lines 116-124 (`ownerBookedUnits`, `reduce`, `Math.min`) | source-verified | pass |
| NPC queue feeds the delivery booking gate | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` lines 283-291; `scheduleHaulBooking` lines 676-693; `schedule_delivery` lines 1346-1379 | source-verified | pass (gate is real) |
| NPC queue feeds queue cost | `logistics.ts#unifiedReceivingQueue` lines 548-573; `rankHaulDestinations` lines 468-518 | source-verified | pass |
| Farm bookings mirror onto the slot | `logistics.ts#withFarmSlotReservation` lines 300-321 | source-verified | partial (7-day window only, any destination) |
| Arena occupancy prices farm NAV | `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` lines 1250-1266; calls at 1317-1342 | source-verified | pass (but constant, see NW-09) |
| Shared market clearing reaches settlement | `src/farmbench/runner/competitors.ts#clearSharedMarket` lines 162-205; only caller `advanced-systems.ts` lines 3001-3006 | source-verified | **fail** (advisory only) |
| Contractor share reaches the booking pool | `src/farmbench/runner/competitors.ts#shareArenaCapacity` lines 223-257; caller `advanced-systems.ts` lines 2979-2983; real booking `src/farmbench/engine/contractor-capacity.ts#bookContractor` lines 363-436 | source-verified | **fail** (advisory only) |
| Two contractor readouts agree | `get_competitors` scales by `farmContractorSharePct` (advanced-systems 3049-3055); `get_shared_market` does not (`foundation.ts#sharedMarketReport` lines 950-961) | source-verified | **fail** |
| Entity is individually consequential | pooled 6,000 declared units vs 5,000 cap | source-verified (arithmetic) | **fail** |

## Complete trace

1. **Slots.** At run open `createCompetitorArenaState` calls `elevatorSlots(catalog, 0, 1)`. For each of seven days it computes `ownerBookedUnits` from `contractor_capacity_pct * 5,000 / 100` for every catalog row, sums them, clamps to the 5,000-unit daily capacity, and writes that same pooled number into **every** slot, plus one round-robin `ownerId` (lines 116-148). The tick refreshes the window from `completedClock` and preserves `farmBookedUnits` by slot id (lines 324-329).
2. **Delivery gate.** `competitorQueueBuForDay(state, day)` filters the slots by day and sums `bookedUnits` (logistics lines 283-291). `scheduleHaulBooking` refuses when `booked + npcBooked + bushels > receivingCapacityBu` with `SLOT_FULL` (lines 676-693); `schedule_delivery` does the same and searches up to eight days ahead for `nextAvailableDay` (lines 1346-1379). `sell_spot` with `scheduleHaul: true` always requests `deliveryDay: state.clock.day` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 342-389), so it has no day-ahead retry.
3. **Queue pricing.** `rankHaulDestinations` adds an occupancy share to each buyer's queued bushels (logistics lines 469-518); `unifiedReceivingQueue` prices idle time from the farm plus NPC queue (lines 548-573). The settlement queue cost in `sell_spot` uses only the farm's own bookings (`markets-tool-sell-spot.ts` lines 720-737, 826-829), so the NPC queue is priced in the offer/ranking but not at the final spot-sale ticket.
4. **NAV.** On scoring, `npcCapacityNavAdjustmentCents` sums `bookedUnits` and `capacityUnits` over the seven slots, clamps occupancy to 1, converts to `round(occupancy * NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY)` and returns `-round(nav * bps / 10,000)` (scoring lines 1250-1266). `scoreFarmRun` applies it to opening holding/forced and terminal holding/forced (lines 1317-1342).
5. **Tool-only contention.** `get_competitors` reconstructs a `CompetitorArena` from persisted rows, then calls `shareArenaCapacity` (base labour = workers, base contractor = `state.contractorCapacityPct ?? 100`), `competitorArenaSummary`, `clearSharedMarket`, and `relativeNavRanking` (advanced-systems lines 2979-3010). `get_shared_market` publishes the same arena summary and seeded contractor quotes but neither clears the market nor applies the arena share (`foundation.ts` lines 915-1012). The actual custom-hire pool is `contractorPoolCrewDays`/`contractorBookedShare` (`contractor-capacity.ts` lines 142-196), which read no arena state.
6. **Observation.** `src/farmbench/engine/observe-views.ts` lines 1941-1977 publishes the seven slots with `availableUnits = capacity - booked - farmBooked`, and `src/farmbench/engine/observe-alerts.ts` lines 3268-3282 emits one "fully booked" alert per slot (up to 5/day).

## Source-derived arithmetic (not runtime-probed)

Declared owner units: hansen 1,750, orchard 1,000, prairie 2,750, willow 500 -> **6,000**; pooled and clamped: **5,000 per slot** (100%).

- **`npc-willow` marginal elevator units: exactly 0.** Without it the other three declare 5,500, still clamped to 5,000. Occupancy stays 1, bps stay 20, and the NAV adjustment is identical at any given NAV. This is an exact cancellation, not a rounding estimate.
- `availableUnits` is 0 for every slot at every tick, and `bookedUnitsByOwner` shares (29.17/16.67/45.83/8.33%) use the 6,000 declared total while the pooled slot books 5,000/day (35,000 over the window).
- Same-day elevator bookings are impossible while NPC slots are in the window: `5,000 + q > 5,000` for every `q > 0` (source-derived impossibility for the elevator receiving key at its 5,000-bu capacity).
- Shared-market clearing: NPC supply `round(2,000 ac * 0.12) = 240 bu/day` (willow 7.2, 3%); without willow `round(1,940 * 0.12) = 233`. Basis impact `min(5, supply/10,000 * 0.5)%` is 0.012% vs 0.01165% - a fraction of a cent at typical prices.
- Contractor share readout: farm base 100 vs NPC 120 -> **45.45%**; without willow 100/110 -> 47.62%. It changes only the advisory percentage, because the booking path ignores it.

## Verdict

**Partial.** The elevator contention is real and settlement-adjacent, but it is saturated, attributed per destination from one pooled number, and marginal-zero for this entity. The shared-market and contractor "pressure" is a readout, not a mechanic: the only settlement-grade effect that survives is a constant NAV adjustment (NW-09).

## Findings

- **NW-07 (High)** - pooled NPC booking fills every elevator slot to 100%, so same-week elevator scheduling is impossible, `availableUnits` is always 0, and the queue alerts fire daily; the pooled queue is also applied to every destination.
- **NW-08 (High)** - `clearSharedMarket`/`shareArenaCapacity` are advisory; the contractor booking path and spot settlement never read them, and the contractor readout disagrees between `get_competitors` and `get_shared_market`.
- **NW-05 (Medium)** - `npc-willow`'s declared pressure cannot change pooled occupancy; its marginal booked units are exactly zero.
- **NW-10 (Medium)** - per-slot `ownerId` is a daily-changing round-robin label over a pooled number; owner shares and pooled totals use different denominators.
- **NW-14 (Low)** - elevator readouts disagree on `availableUnits`, and the farm reservation mirror is window-bound and destination-blind.
