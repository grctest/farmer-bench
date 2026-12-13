# Stage 4 - Booking dependency

**Question:** when required, does the sale refuse to settle until a logistics booking and haul exist?

## What works (source-verified)

- With `enforceDelivery` true, `sell_spot` refuses an undelivered lot with `DELIVERY_REQUIRED` unless the caller asks to schedule a haul (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-368`).
- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1303-1410`) books a dated receiving slot; `haul_load` (`:952-1302`) requires a same-day booking covering the load (`:1078-1096`) and activates the truck work order; completion moves the grain into `elevator` storage (`src/farmbench/engine/crop-haul.ts:471-718`).
- `settle_elevator` requires `lot.storageStructureId === 'elevator'` and names `haul_load` + `activate_work_order` when it is not (`logistics.ts:1504-1541`).
- `sell_spot` treats a lot already in `elevator` storage (or at the destination) as delivered (`markets-tool-sell-spot.ts:338-341`).

## What is broken or missing for an agent

### M32-02 - `sell_spot`'s own haul-booking path charges no freight

When the enforced sale books the haul, it calls `scheduleHaulBooking` (`markets-tool-sell-spot.ts:361-368`; helper `logistics.ts:608-796`), which creates and activates a haul work order and a delivery booking but posts **no freight**. Freight is posted only by the `haul_load` handler (`logistics.ts:1238-1254`), and `applyHaulWorkOrder` posts only the handling fee (`crop-haul.ts:563-572`). The `sell_spot` file contains no freight reference at all.

**Why it matters:** two routes to the same haul price it differently - `haul_load` charges `distance × loads × 185 c/km`, the `scheduleHaul` shortcut charges nothing. An agent can move grain to the elevator for free through the enforced sale path.

**Fix:** charge the same `freightCostCents` in `scheduleHaulBooking` (or route the booking through the `haul_load` handler's posting), so one haul has one freight bill regardless of the entry tool.

### M32-01 - `settle_elevator` is not the only settlement path, and `sell_spot` bypasses the ticket

A delivered lot can be sold directly by `sell_spot` (`markets-tool-sell-spot.ts:750-779`). The checked-in test `tests/unit/engine/physical-delivery-hauling.test.ts:83-104` puts a lot in `elevator` storage and expects `sell_spot` to return `OK` with cash; read, not run. That path has its own drying/shrink/moisture gate but does not run the receiving inspection reveal, bin-mixing grade step, persisted settlement receipt or ticket-to-cash reconciliation of `settle_elevator` (`logistics.ts:1724-2015`).

**Why it matters:** the inspection and bin-mixing mechanics audited in prompt 30 can be bypassed by choosing `sell_spot` for a delivered lot, and two settlements of the same lot produce different evidence.

**Fix:** either route delivered-lot spot sales through the elevator ticket, or make the ticket-only mechanics (inspection, bin mixing, receipt) shared by both paths, or document the two paths and their different evidence explicitly.

### L32-06 - The `scheduleHaul` booking bypasses receiving hours

`sell_spot` passes `allowOutOfHours = true` to `scheduleHaulBooking` (`markets-tool-sell-spot.ts:361-368`; parameter at `logistics.ts:615`), while `schedule_delivery` refuses `OUT_OF_HOURS` outside the catalog slots (`:1317-1333`; `spot_elevator` is morning/afternoon). An evening sale can therefore book a same-day delivery after the receiving window has closed, with the missed-window exposure that follows.

**Fix:** use the same receiving-hours gate on both booking entry points, or document why the sale path is exempt.

## Evidence

- Source symbols: `sell_spot`, `schedule_delivery`, `haul_load`, `settle_elevator`, `scheduleHaulBooking`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:342`) -> `scheduleHaulBooking` (`:361`) -> work order (`logistics.ts:738-771`) -> `applyHaulWorkOrder` (`crop-haul.ts:471`) -> `settle_elevator` (`logistics.ts:1411`) or direct `sellSpotLot` (`markets-tool-sell-spot.ts:750-779`).
- No dispatcher probe was run.
