# 03 — Sell branches

## Question

Do the `sell_spot` `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches in `markets-tool-sell-spot.ts` both exist and route correctly?

## Answer — **Both exist and both route**, but only when `enforceDelivery` is true

### `DELIVERY_REQUIRED` (lines 340–358)

Reached when `enforceDelivery` is true, a lot exists for the crop, the lot is not already at the elevator/destination, and `scheduleHaul`/`truckId` is not supplied. Returns:

```json
{ "code": "DELIVERY_REQUIRED",
  "data": { "crop": "corn", "lotId": "L-ENF-PROBE", "quantity": 100,
            "destination": "direct_csa", "enablingTool": "haul_load",
            "reason": "spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true" } }
```

Probed in `run/probe-enforced.out.json` (`sellBeforeBooking`): cash delta **0**, lot quantity unchanged at 1000.

### `DELIVERY_DEFERRED` (lines 730–758)

Reached when `enforceDelivery` is true, a lot exists, and `elevatorQueueCost(queuedBu, quantity).throughput.deferredOfferedBu > 1e-9` — i.e. the single ticket exceeds the 5,000 bu/day unloading throughput (`ELEVATOR_UNLOADING_RATE_BU_PER_HOUR` 500 × `ELEVATOR_OPERATING_HOURS_PER_DAY` 10). Probe `run/probe-deferred.out.json`: selling 6,000 bu from an elevator-stored lot returned:

```json
{ "code": "DELIVERY_DEFERRED",
  "data": { "destination": "coop_contract", "quantity": 6000,
            "queuedBu": 0, "deferredBu": 1000, "queueWaitHours": 0 } }
```

Cash delta **0**, lot unchanged at 7,000. Direction/correctness confirmed.

### `scheduleHaul` branch (lines 360–390)

`scheduleHaul: true` (or `truckId`) calls `scheduleHaulBooking` and returns `DELIVERY_SCHEDULED` with a booking and a proposed `haul_grain` work order before any cash: `run/probe-schedulehaul.out.json` shows `workOrderId: WO-001`, `bookingId: DELIVERY-1`, `cashDelta: 0`.

### The routing defect

In the default run (`enforceDelivery` false because of `hasDeliveryInfrastructure`), the `DELIVERY_REQUIRED` / `DELIVERY_DEFERRED` branches are **never evaluated** — see [06-default-run-probe.md](06-default-run-probe.md). The branches work; the gate that reaches them does not fire by default.

### Observed nuance: queue/destination ranking can hide the deferred branch

`rankHaulDestinations` filters channels whose remaining receiving capacity is below the sale quantity (`remainingReceivingBu` at `logistics.ts:160`) and prices the queue wait into net revenue. In a realistic ranked flow, a buyer large enough for `booked > 5,000` either gets filtered out or loses rank to the spot elevator, so `DELIVERY_DEFERRED` is reachable mainly when a single ticket exceeds the unloading throughput. Not a bug in the branch itself, but it means the branch is an edge, not the normal path. `runtime-probed`.

