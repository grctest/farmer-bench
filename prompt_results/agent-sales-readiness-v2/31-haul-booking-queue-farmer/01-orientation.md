# 01 — Orientation

**Stage question:** do observation and market reads expose slot availability,
queue depth and freight before a booking is made?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-obs.ts`, `run/probe-matrix-edges.ts`)

## What the design intends

`lat.md/marketing-channels.md#Elevator and freight` says the ranked buyer owns
its own receiving key with a band from
`catalog/data/grain-handling/receiving.json`, and that
`remainingReceivingBu` / `receivingDestinationCapacities` expose the free
capacity per destination in `get_elevator_matrix`, while `rankHaulDestinations`
and `haulDistanceKm` rank a destination. `lat.md/events-markets.md#Markets and
prices` says quotes are state-derived and re-readable before settlement.

## What the code does

- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:848`)
  returns `destinations[]` with `netRevenueCents`, `transportCostCents`,
  `queueWaitHours`, `queueIdleCostCents`, `remainingCapacityBu`, plus
  `receivingDestinations[]` (`receivingCapacityBu` /
  `remainingReceivingBu` at `logistics.ts:142`, `:160`).
- `get_observation` exposes `sales.elevator` from
  `src/farmbench/engine/observe-views.ts:2845` with per-slot
  `capacityUnits`/`bookedUnits`/`availableUnits`, `deliverySlots`,
  `handlingCentsPerBu`, `freightCentsPerKm` and
  `queueCostCentsPerHour: 4500`, `enablingTool: 'get_elevator_slots'`.
- `get_elevator_slots` is a schema-less foundation read
  (`src/farmbench/tools/registry/foundation.ts:254`); passing any argument is a
  `VALIDATION_ERROR` because the schema has no properties.
- `bookedDeliveryBu` (`logistics.ts:579`) and `competitorQueueBuForDay`
  (`logistics.ts:305`) are the same two charges the booking gate uses.

## Runtime probe (seed 1, day 200)

`run/probe-haul.ts` (matrix crop form):

```json
{
  "code": "OK",
  "dest": "coop_contract",
  "npcBookedBu": 4000,
  "receivingDestinations": [
    { "dest": "elevator", "capacityBu": 5000, "remainingBu": 1000 },
    { "dest": "spot_elevator", "capacityBu": 5000, "remainingBu": 1000 },
    { "dest": "coop_contract", "capacityBu": 6000, "remainingBu": 6000 }
  ]
}
```

`run/probe-obs.ts`: `sales.elevator.slots[0]` reports
`capacityUnits: 5000, bookedUnits: 4000, availableUnits: 1000`; calling
`get_elevator_slots` with `{ "day": 200 }` returns `VALIDATION_ERROR`
(`must NOT have additional properties`).

`run/probe-matrix-edges.ts` shows the read tool's two defects:

```json
{
  "cropForm": {
    "code": "OK",
    "moisturePct": 24,
    "dest": "coop_contract",
    "destinations": [
      { "buyerId": "coop_contract", "disposition": "reject", "netRevenueCents": 0 },
      { "buyerId": "direct_csa", "disposition": "reject", "netRevenueCents": 0 },
      { "buyerId": "spot_elevator", "disposition": "reject", "netRevenueCents": 0 }
    ]
  },
  "withMoisture": { "code": "VALIDATION_ERROR" },
  "lotForm": { "code": "OK", "quantityRanked": 500, "dest": "direct_csa" }
}
```

## What works

- Slot capacity, per-destination free capacity, NPC occupancy, freight estimate
  and queue wait are all readable before a booking.
- Observation and the booking gate agree on the shared-elevator occupancy
  (4,000 of 5,000 bushels).

## What is broken for an agent

1. **The crop/quantity form of `get_elevator_matrix` is unusable.** With no
   `lotId`, moisture defaults to the catalog midpoint
   (`typical_harvest_moisture_pct`, 24 % for corn, `logistics.ts:900-903`);
   every destination returns `disposition: 'reject'` and `netRevenueCents: 0`,
   so the "rank by net revenue" field is always zero and the order is a
   tie-break. `moisturePct` cannot be supplied — the schema has
   `additionalProperties: false` and no `moisturePct` property, so the probe's
   `moisturePct: 15` is a `VALIDATION_ERROR`.
2. **The lot form ignores the requested haul quantity.** `get_elevator_matrix`
   sets `quantityBu = lot?.quantity ?? ...` (`logistics.ts:886`) and never
   echoes the caller's `bushels` in `ignoredArgs`; the probe asked for 100 bu
   and the tool ranked the full 500 bu lot.
3. `get_elevator_slots` rejects `day`/`dayIndex`, although the observation
   advertises it as the enabling tool for a per-slot read.
4. The elevator matrix lists direct channels (`direct_csa`) alongside elevator
   buyers; the ranking includes their premium, but `settle_elevator` is the only
   downstream path the matrix points at.

## Fixes

- In `getElevatorMatrix.invoke`, accept a `moisturePct` input and default a
  crop-only query to a realistic dry grain (e.g. the handling profile's drying
  gate) instead of the harvest midpoint; echo `bushels` as used or ignored when
  `lotId` is supplied.
- Add optional `day`/`dayIndex` to the `get_elevator_slots` schema (or drop the
  argument from the advertised enabling call).
- Filter `rankHaulDestinations` to elevator-type channels when the caller asks
  for the elevator matrix, or label each row's settlement tool.
