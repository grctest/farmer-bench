# 04 — Queue

**Stage question:** does `elevatorQueueThroughput` produce a real wait that
delays settlement?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-loop.ts`)

## What the design intends

`lat.md/marketing-channels.md#Elevator and freight` says
`elevatorQueueThroughput` and `elevatorQueueWaitHours` bound delivery.
`lat.md/events-markets.md#Markets and prices` says quotes and settlement are
state-derived.

## What the code does

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:534`):
  unloading capacity = `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR` (500) ×
  `ELEVATOR_OPERATING_HOURS_PER_DAY` (10) = 5,000 bu/day; it returns
  `acceptedOfferedBu`, `deferredOfferedBu` and
  `queueWaitHours = remainingQueueBu / 500` (`elevatorQueueWaitHours`,
  `elevator.ts:518`).
- `elevatorQueueCost` (`elevator.ts:132`) prices the wait at
  `TRUCK_QUEUE_IDLE_CENTS_PER_HOUR = 4500`.
- `unifiedReceivingQueue` (`logistics.ts:598`) adds
  `bookedDeliveryBu` + `competitorQueueBuForDay(state, day)` (no destination
  argument) and returns the wait and idle cost.
- **Settlement path (`settle_elevator`):** computes the queue (`logistics.ts:1747`),
  refuses with `DELIVERY_DEFERRED` when
  `queue.throughput.deferredOfferedBu > 0` (`:1759`), and posts the idle cost
  to the ledger (`:2093-2111`, `Elevator queue idle: <lot>`), reporting
  `queueCostCents` and `netRevenueCents = finalRevenue - queueCostCents`.
- **Haul path (`haul_load`):** computes the same queue (`logistics.ts:1175`)
  and reports `queuedBu`, `queueWaitHours`, `queueIdleCents`, `acceptedBu`,
  `deferredBu` in the result (`:1352-1353`) but only posts **freight**
  (`:1309-1330`).
- **`sell_spot` with `enforceDelivery`:** computes the queue
  (`markets-tool-sell-spot.ts:733`), refuses `DELIVERY_DEFERRED` and posts
  `queueIdleCostCents` (`:765-786`).

## Runtime probe (seed 1, day 200)

`run/probe-haul.ts` — haul 892 bu against a 5,000 bu coop booking:

```json
{
  "code": "OK",
  "queuedBu": 8108,
  "queueWaitHours": 6.216,
  "queueIdleCents": 27972,
  "acceptedBu": 0,
  "deferredBu": 892,
  "freightCents": 777,
  "cashDeltaAfterHaul": -777
}
```

`run/probe-loop.ts` — after that single haul, `settle_elevator` on the receipt:

```json
{ "code": "DELIVERY_DEFERRED", "queueWaitHours": 4.432,
  "deferredBu": 892, "queuedBu": 7216, "cashDelta": 0 }
```

## What works

- The wait is computed from state, is deterministic, and is real money at
  settlement: `settle_elevator` posts the idle cost and can refuse with
  `DELIVERY_DEFERRED`.
- A load larger than the whole day's unloading capacity (5,000 bu) is deferred.

## What is broken for an agent

1. **The queue never delays settlement in time.** A settlement that is not
   deferred pays on the same phase; the "wait" is only a priced idle cost
   (`queueIdleCents`), never a deferred delivery day. The doc's "bound delivery"
   reads stronger than the code.
2. **`haul_load` silently ignores its own deferral.** It reports
   `deferredBu: 892, acceptedBu: 0` and still completes the haul, charging only
   freight; the idle cost does not appear until `settle_elevator`, so an agent
   cannot price the queue at booking time (`queueIdleCents` is shown but not
   charged).
3. **`unifiedReceivingQueue` charges the shared-elevator NPC queue to every
   destination.** It calls `competitorQueueBuForDay(state, state.clock.day)`
   without a `dest`, so the 4,000 bu NPC arena queue is counted against
   `coop_contract` even though the booking gate counted zero NPC occupancy
   there. That is why the 892 bu coop haul reports `queuedBu: 8108`.
4. **Self-deferral from the farm's own booking.** `unifiedReceivingQueue` adds
   `bookedDeliveryBu(state, canonicalDest(dest), today)` which still includes
   the farm's unconsumed booking. After hauling 892 of a 5,000 bu booking,
   `queuedBu = 4108 + 4000 - 892 = 7216`; `processed = 5000`, so
   `accepted = 0` and `settle_elevator` returns `DELIVERY_DEFERRED` on a load
   that is physically at the elevator. The agent must haul the entire booking
   (impossible with one truck in one day — see `05-booking.md`) before any
   receipt can settle.

## Fixes

- Pass `dest` into the `competitorQueueBuForDay` call in `unifiedReceivingQueue`
  so NPC occupancy only hits the shared elevator keys.
- Exclude the farm's own unconsumed booking from the settlement queue (it is
  future/queued work, not a queue ahead of the receipt), or consume the booking
  at `haul_load` before computing the queue.
- Either post `queueIdleCents` in `haul_load` (matching the reported number) or
  document that it is settled at `settle_elevator`; make `haul_load` refuse or
  flag `deferredBu > 0` consistently with `settle_elevator`.
