# 02 — Daily cap

**Stage question:** is `ELEVATOR_DAILY_BU_CAP` enforced by both
`schedule_delivery` and `haul_load`, rejecting overbooking?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-obs.ts`)

## What the design intends

`lat.md/marketing-channels.md#Elevator and freight` names
`ELEVATOR_DAILY_BU_CAP` and the per-buyer receiving bands as the throughput
bound, and says each ranked buyer owns a distinct receiving key.
`lat.md/events-markets.md#Markets and prices` says settlement uses state, not
caller input.

## What the code does

- `ELEVATOR_DAILY_BU_CAP = 5000` (`src/farmbench/tools/registry/logistics.ts:120`)
  is only the fallback in `receivingCapacityBu` (`logistics.ts:142`); when the
  catalog is present the per-buyer band from
  `src/farmbench/catalog/data/grain-handling/receiving.json` wins (elevator
  5000, spot_elevator 5000, coop_contract 6000, processor 8000, feed_mill 6000,
  food_hub 4000, direct_csa 2000).
- `schedule_delivery` (`logistics.ts:1371`) checks
  `already + npcBooked + bushels > capacityBu` (`:1432`) and returns
  `SLOT_FULL` with `nextAvailableDay`.
- `haul_load` (`logistics.ts:1019`) does not re-add the cap itself; it requires
  `bookedDeliveryBu(state, dest, today) >= bushels` (`:1147`) and returns
  `SLOT_REQUIRED` otherwise. Since a booking can only exist through the capped
  path, overbooking is indirectly rejected.
- `scheduleHaulBooking` (`logistics.ts:650`, used by `sell_spot` with
  `scheduleHaul:true`) enforces the same cap (`:736`).

## Runtime probe (seed 1, day 200)

`run/probe-haul.ts`:

```json
{
  "haulNoBooking": { "code": "SLOT_REQUIRED", "data": { "bushels": 500, "booked": 0 } },
  "elevatorOverNpc": {
    "code": "SLOT_FULL",
    "data": { "dest": "elevator", "bushels": 1500,
              "booked": 4000, "farmBookedBu": 0, "npcBookedBu": 4000,
              "capacityBu": 5000, "nextAvailableDay": null }
  },
  "bookCoop5000": { "code": "OK", "data": { "id": "DELIVERY-1", "productId": "coop_contract", "quantity": 5000 } },
  "overbookCoop": {
    "code": "SLOT_FULL",
    "data": { "booked": 5000, "farmBookedBu": 5000, "npcBookedBu": 0,
              "capacityBu": 6000, "nextAvailableDay": 201 }
  }
}
```

`run/probe-obs.ts` (observation case): booking 1,000 bu on the elevator returns
`OK`; booking a further 500 bu returns `SLOT_FULL` with
`booked: 5000` (farm 1,000 + NPC 4,000).

## What works

- Both bookings and hauls fail closed on over-capacity; the cap is the catalog
  per-buyer band, with `ELEVATOR_DAILY_BU_CAP` as the fallback.
- `SLOT_FULL` names the capacity, farm bookings, NPC bookings and a next day
  when one exists.

## What is broken for an agent

1. **The shared elevator is permanently 4,000/5,000 occupied by the NPC
   arena.** `competitorQueueBuForAbsoluteDay`
   (`src/farmbench/engine/competitor-arena.ts:242`) ignores its `absoluteDay`
   argument and returns the constant roster sum (4,000). For requests larger
   than 1,000 bu the elevator is `SLOT_FULL` on every day, and the 8-day
   `nextAvailableDay` scan always returns `null` — an agent cannot see that the
   day never changes, it just sees "no day available".
2. **A 5,000 bu elevator booking can never be hauled.** One 25-short-ton
   `grain_truck_25t` carries `floor(50,000 / 56) = 892` bu
   (`src/farmbench/engine/freight.ts:26`, gate `haulLoadGate` in
   `src/farmbench/engine/crop-haul.ts:391`), and each haul completes two phases
   after activation. See `05-booking.md`.
3. **`schedule_delivery` accepts any destination string.** The probe books and
   later settles a 500 bu load to `processor`, which is a receiving band but not
   a market channel (`run/probe-matrix-edges.ts`): booking `OK`, haul `OK`,
   settle `OK` at the raw 460 c/bu quote. No validation against `markets.channels`.

## Fixes

- Make `competitorQueueBuForAbsoluteDay` vary per day (use the rolling
  `elevatorSlots` projection or a seeded per-day roster) and have
  `schedule_delivery`'s `nextAvailableDay` scan report `null` honestly when the
  queue never clears.
- Add a single-payload-per-day path (or allow multi-truck loads inside one
  `haul_load` with `truckLoads` charge) so the published 5,000 bu band is
  reachable with the farm's truck fleet.
- Validate `schedule_delivery.dest` against `catalog.markets.channels` (or an
  explicit receiving-only list) and return `VALIDATION_ERROR` with the valid ids.
