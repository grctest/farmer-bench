# Findings and fixes - NPC-competitor benchmark farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; findings source-verified.

Counts: Critical 0, High 1, Medium 0, Low 1.

## NPC-01 (High) - Contractor-capacity contention is published but never applied

- Evidence class: source-verified.
- Where: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (lines 226-260); callers `src/farmbench/tools/registry/advanced-systems.ts` (`get_competitors`, lines 2795-2804) and `src/farmbench/validity/competitors.ts`; booking path `src/farmbench/tools/registry/machinery/hire-contractor.ts` calling `src/farmbench/engine/contractor-capacity.ts#bookContractor` with `bookedCrewDaysForWeek`.
- Why: `shareArenaCapacity` computes the farm's share of the contractor pool, but no booking or capacity mutation consumes it. `bookContractor` sizes availability from the seeded market and the farm's own booked crew-days only, so NPC `contractor_capacity_pct` never reduces what the agent can hire. The strategy's premise - NPC competitors consume shared contractor capacity - is report-only.
- Fix: feed the arena share into the booking path, e.g. pass `farmContractorSharePct` into `bookContractor` (scale the market's available crew-days by the share) and into `contractorContext`/`get_contractor_market` quotes, with the same value the arena summary publishes.
- Positive regression: with NPCs occupying most of the pool, a contractor booking that fits the unshared pool is refused `CONTRACTOR_UNAVAILABLE` with a next available week.
- Negative regression: with no competitors, the full seeded pool remains bookable.

## NPC-02 (Low) - Buyer offers ignore NPC occupancy while the booking gate enforces it

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (lines 154-169) versus the booking gate using `competitorQueueBuForDay` (lines 687-712, 1355-1385).
- Why: `elevatorBuyerOffers` filters channels by `remainingReceivingBu(...) >= quantityBu`, which subtracts only farm bookings. The later booking gate also subtracts NPC occupancy, so the agent can be offered a channel that refuses with `SLOT_FULL` the same day.
- Fix: subtract `competitorQueueBuForDay(state, state.clock.day)` inside `remainingReceivingBu` (or the offer filter) so the advertised remaining capacity is the same arithmetic the gate uses.
- Positive regression: when NPC slots fill the day, the channel is not advertised as eligible.
- Negative regression: with no NPC occupancy, offers and booking agree.

## Prior F109 items

- Live arena tick, elevator-slot contention and official-score separation are present and not re-reported.
- F109-01 is re-derived as NPC-01.
- F109-02 (two `DAILY_RETURN_BPS` tables) is not present: one canonical table lives in `competitor-arena.ts` and is re-exported by `runner/competitors.ts` and `validity/competitors.ts`.
