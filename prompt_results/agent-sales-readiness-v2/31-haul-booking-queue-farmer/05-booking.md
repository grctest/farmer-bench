# 05 — Booking and haul

**Stage question:** do `schedule_delivery` and `haul_load` mutate state and move
grain toward a payable ticket?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-loop.ts`, `run/probe-standing-price.ts`, `run/probe-year.ts`)

## What the design intends

`lat.md/marketing-channels.md#Elevator and freight` says the live capability is
`haul_load`, `schedule_delivery`, or `sell_spot` with `scheduleHaul:true`; a
booking reserves a delivery window and a haul moves grain into elevator storage
for a payable ticket. `lat.md/machinery-labor.md#Machinery wear` adds the truck
double-booking refusal.

## What the code does

- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1371`) checks
  delivery hours (`deliverySlotsForDest`/`deliveryWithinHours`, `:1382`),
  validates `deliveryDay` and `bushels`, checks the per-buyer capacity, then
  appends a `scheduled` row (`productId = canonicalDeliveryDest(dest)`,
  `quantity`, `unit`) and a mirrored slot reservation
  (`withFarmSlotReservation`).
- `haul_load` (`logistics.ts:1019`) requires: a real `fieldId`, a `bu` lot,
  unreserved lot quantity (and no crop-share reservation), a same-day covering
  booking (`:1147`, `SLOT_REQUIRED`), enough cash for freight (`:1165`), and a
  haul-capable truck within payload (`haulLoadGate`,
  `src/farmbench/engine/crop-haul.ts:391`). It creates a `haul` work order,
  auto-activates it, consumes the booking quantity and posts freight to
  `marketing`/`cash`.
- On work-order completion, `applyHaulWorkOrder`
  (`src/farmbench/engine/crop-haul.ts:470`) moves the grain to the deterministic
  receipt lot `L-<order>-ELEV` with `storageStructureId: 'elevator'` and posts
  the handling fee (`ELEVATOR_HANDLING_CENTS_PER_BU = 3`).
- `settle_elevator` requires `storageStructureId === 'elevator'` (`:1574`) and
  prices the lot from engine state; caller prices are only echoed in
  `ignoredArgs`.

## Runtime probe (seed 1, day 200)

`run/probe-haul.ts` (coop booking 5,000 bu, haul 892 bu):

```json
{
  "code": "OK",
  "dest": "coop_contract",
  "freightCents": 777,
  "distanceKm": 4.2,
  "truckLoads": 1,
  "workOrderId": "WO-001",
  "activationCode": "OK",
  "cashDeltaAfterHaul": -777
}
```

After two ticks (`run/probe-haul.ts`):

```json
{
  "ticksToReceipt": 2,
  "receipt": { "id": "L-WO-001-ELEV", "productId": "corn", "quantity": 892,
               "storageStructureId": "elevator" },
  "workOrders": [ { "id": "WO-001", "operation": "haul", "status": "complete" } ],
  "lotAfterHaul": [ { "id": "L-HAUL-PROBE", "quantity": 4108 } ]
}
```

`run/probe-standing-price.ts` — a 500 bu booking fully hauled in the same day
settles cleanly: `haulCode: "OK"`, `settleCode: "OK"`,
`settlementCents: 225310`, `cashDelta: 225310`.

## What works

- Both tools mutate real state: booking row + slot reservation, haul work
  order, freight ledger posting, handling fee, lot transfer and a settleable
  receipt.
- The booking requirement is enforced (`SLOT_REQUIRED` without a same-day
  covering booking).
- The freight is engine-derived (`distance × truckLoads × 185c/km`) and the
  cash ledger moves by exactly the posted freight.

## What is broken for an agent

1. **The 5,000 bu daily slot cannot be filled by the farm's single truck.** The
   truck payload is 892 bu (`truckCapacityBu(56)`), a haul completes two phases
   later (`morning → evening`), and the next phase is `night`, when
   `haul_load` returns `PHASE_NOT_ALLOWED`. A 5,000 bu booking is therefore
   only ever partially hauled (one 892 bu load at best) and the remaining
   4,108 bu becomes an 8 c/bu missed-window penalty at the night pass.
2. **Untrafficable fields surface as a harness error, not a refusal.**
   `haul_load` calls `createOperationWorkOrder`, which returns the raw work
   window code (`TRAFFICABILITY`, `work-windows.ts:224`); `TRAFFICABILITY` is
   not in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:750`), so the
   dispatcher rewrites it to `HARNESS_ERROR: tool haul_load returned
   unregistered result code TRAFFICABILITY` (`dispatcher.ts:1615`). Observed in
   `run/probe-year.ts` on year-1 day 200. After three identical failing calls
   the session locks with `LIMIT_REACHED`.
3. **Night-phase calls are rejected (`PHASE_NOT_ALLOWED`).** `haul_load` and
   `settle_elevator` are `M/A/E` tools; a haul started in the evening completes
   after the booking day ends, so the booking can expire before the receipt is
   sellable.
4. **A partial haul blocks settlement of the already-delivered load** (see
   `04-queue.md`): `DELIVERY_DEFERRED` from the farm's own unconsumed booking.
5. `schedule_delivery` accepts any destination string, including non-channel
   receiving keys like `processor` (`run/probe-matrix-edges.ts`), which then
   settles at the raw quote through `settle_elevator`.

## Fixes

- Map unregistered work-window codes to a registered result code (e.g.
  `TRAFFICABILITY` → `WEATHER_BLOCKED` with `enablingTool: 'manage_work_windows'`)
  at the `createOperationWorkOrder` boundary, and add the code to
  `TOOL_RESULT_CODES`.
- Let `haul_load` accept multiple truck loads (`truckLoads`) charged as
  `loads × distance × 185` so a 5,000 bu booking can be hauled in one day, or
  size the daily band to the reachable truck capacity.
- Validate `schedule_delivery.dest` against `catalog.markets.channels`.
