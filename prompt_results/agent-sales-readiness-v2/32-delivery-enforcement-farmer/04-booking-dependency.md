# 04 — Booking dependency

## Question

When delivery is required, does the sale refuse to settle until a logistics booking and haul exist?

## Answer — **Yes, under enforcement**; a booking alone is not enough

The enforced path is a three-step chain proven end-to-end in `run/probe-enforced.out.json` (`seed: '1'`, day 200/201):

| Step | Tool | Observed result |
|---|---|---|
| 1. Sell without booking or haul | `sell_spot` | `DELIVERY_REQUIRED`, `enablingTool: 'haul_load'`, cash 0, lot 1000 |
| 2. Book a slot | `schedule_delivery` | `OK`, booking `DELIVERY-1` (100 bu, day 201, dest elevator) |
| 3. Sell after booking, still no haul | `sell_spot` | `DELIVERY_REQUIRED` again, cash 0 |
| 4. Haul against the booking | `haul_load` | `OK`, `WO-001`, `activationCode: OK`, freight 3,330c, `acceptedBu: 100`, `deferredBu: 0` |
| 5. Tick 2 phases | `endPhase` | receipt lot `L-WO-001-ELEV` at `storageStructureId: 'elevator'`, qty 100 |
| 6. Sell delivered lot | `sell_spot` | `OK`, `buyer: direct_csa`, `deliveredLotId: L-WO-001-ELEV`, cash +22,942c |
| 7. Settle the receipt | `settle_elevator` | `OK`, `settlementCents: 23,000`, ticket `SETTLE-WO-001-0-201-L-WO-001-ELEV`, cash +23,000c |

### Booking is enforced by `haul_load`

`haul_load` (`src/farmbench/tools/registry/logistics.ts:1019`) looks for a same-day delivery booking (`coveringBooking`) and returns `SLOT_REQUIRED` when `bookedDeliveryBu < bushels`. `settle_elevator` (`logistics.ts:1486`) refuses any lot whose `storageStructureId !== 'elevator'` with `NOT_AT_ELEVATOR` and `enablingTool: 'haul_load'` — observed in `run/probe-enforced.out.json` (`settleElevator` on the un-hauled state gave `NOT_AT_ELEVATOR`).

### Capacity gate

`schedule_delivery` (`logistics.ts:1371`) accepts only inside the destination's receiving slots (morning/afternoon for `spot_elevator`), checks capacity minus farm bookings minus the NPC arena (`remainingReceivingBu`), and returns `SLOT_FULL` with `nextAvailableDay` when overbooked. `ok`.

### Work-order activation

`haul_load` creates a `haul_grain` work order and tries to activate it in the same call via `activateOperationWorkOrder`; when activation succeeds the freight posts immediately and the deposit arrives after 2 ticks (observed). If activation fails the tool returns before posting freight and leaves the booking unconsumed.

### Caveat

The booking/hail chain is only entered when `enforceDelivery` is true. In the default `--seed 1` run it is never entered (see [06-default-run-probe.md](06-default-run-probe.md)), so "when required" is itself broken by default.

