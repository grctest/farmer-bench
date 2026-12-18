# Stage 2 — Daily cap

**Question:** is `ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`, rejecting overbooking?

**Docs:** `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/events-markets.md#Supply shocks and competitors`, `lat.md/tool-catalog.md#Markets and logistics`.

## What works

- **source-verified** `src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP` is 5,000. `receivingCapacityBu` returns the catalog band for a known receiving key (`receiving.json`: elevator/spot_elevator 5,000, coop 6,000, processor 8,000, feed mill 6,000, food hub 4,000, CSA 2,000) and falls back to the constant for an unknown destination.
- **source-verified** `schedule_delivery` computes `already = bookedDeliveryBu(...)`, `npcBooked = competitorQueueBuForDay(state, dueDay)`, `capacityBu = receivingCapacityBu(...)` and refuses when `already + npcBooked + bushels > capacityBu`, returning `SLOT_FULL` with every component and a `nextAvailableDay`.
- **source-verified** `src/farmbench/tools/registry/logistics.ts#haulLoad` requires a same-day booking covering the bushels (`bookedDeliveryBu(...) < bushels` → `SLOT_REQUIRED`) and consumes that booking only after the work order is created. `scheduleHaulBooking` (used by `sell_spot scheduleHaul`) performs the same capacity check as `schedule_delivery`.
- **probe-verified (P1)** On seed 1: `schedule_delivery` `{dest: elevator, bushels: 5000}` → `SLOT_FULL`; `{dest: elevator, bushels: 100}` → `SLOT_FULL` (booked 5,000, NPC 5,000, capacity 5,000); `{dest: processor, bushels: 3000}` → `OK`; `{dest: coop_contract, bushels: 1000}` → `OK`, `1001` → `SLOT_FULL`.

## What is broken or missing

- **probe-verified (P1) / source-verified** The 5,000-bu elevator day is fully consumed by NPCs before the agent acts. `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sets `bookedUnits = min(ELEVATOR_DAILY_CAPACITY_UNITS, Σ competitorBookedUnits)`. The shipped competitors declare 35 + 20 + 55 + 10 = **120%** of the day (`src/farmbench/catalog/data/competitors/competitors.json`), so every slot is 5,000/5,000 from day 1. `competitorQueueBuForDay` then charges that same 5,000 against *every* destination in `schedule_delivery`, so all 5,000-capacity buyers (elevator, spot_elevator, direct_local, florist…) are unusable, the 4,000/2,000 buyers (food_hub, direct_csa) have no room either, and only processor (8,000), coop and feed mill (6,000) have any headroom.
- **source-verified** `ELEVATOR_DAILY_BU_CAP` is **not** the real limit on either tool: it is only the fallback for destinations with no catalog band. The real limit is the per-buyer band minus the destination-agnostic NPC number.
- **source-verified** `haul_load` has no direct cap check. The cap binds only because a booking must exist; a booking is a generic bushel reservation not tied to a lot, truck or field.
- **probe-verified (P1) / source-verified** `nextAvailableDay` is a false remedy. The competitor arena keeps only seven days (`ELEVATOR_SLOT_DAYS = 7`), so at opening day 8 has no slot record and looks free (`nextAvailableDay: 8`); by the time day 8 arrives the arena will again hold 5,000 NPC bushels. The search also checks capacity only for the named destination, not whether the day will still be free.
- **source-verified** Booking capacity is not bounded by what the trucking fleet can haul that day. One `grain_truck_25t` (one truck slot from `capacityResourcesForState`) moves at most 892 bu per `haul_load` (see stage 5), so a 3,000-bu processor booking cannot be cleared by one truck in one day and the remainder is exposed to the miss penalty.

## Fix

1. Reserve agent headroom in the competitor arena: cap NPC booked units below the day (for example 60–70%) or allocate NPC volume per destination rather than wholesale. Publishing the remaining share as a constant keeps the arena deterministic.
2. Make `competitorQueueBuForDay` destination-aware (or divide the shared NPC volume across receiving keys) so one arena total cannot block every buyer at once.
3. Recompute `nextAvailableDay` from the full-year NPC level (or mark it "provisional within the seven-day window").
4. Bound `schedule_delivery` by `truckLoadsForBushels(bushels) × truckCapacityBu` and by truck slots, or document that a booking may not be clearable.
5. Keep `ELEVATOR_DAILY_BU_CAP` as an explicit fallback and add a readout that names which authority set the limit for each destination.
