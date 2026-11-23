# Stage 4 — Queue

`elevatorQueueThroughput` computes a deterministic wait and a deferral quantity, and its numbers do reach tool result data and a `DELIVERY_DEFERRED` gate. But the queue is built from the farm's **own leftover same-day bookings**, which `haul_load` has already consumed, so in the normal book→haul→settle flow `queuedBu`, `queueWaitHours` and `queueIdleCents` are all zero (probe-confirmed). The wait is advisory at haul time and only charged to cash at settlement when leftover bookings exist. [[lat.md/marketing-channels#Elevator and freight]]

## What works

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:395-432`) allocates a 10-hour day at 500 bu/h (`ELEVATOR_UNLOADING_RATE_BU_PER_HOUR = 500`, `ELEVATOR_OPERATING_HOURS_PER_DAY = 10`, `:26-28`) → 5,000 bu unloading capacity, returning `acceptedOfferedBu`, `remainingQueueBu`, `deferredOfferedBu` and `queueWaitHours`. It has live callers through `elevatorQueueCost` (`:126-151`) and `elevatorBuyerAlternatives` (`:482`).
- `queueIdleCostCents` prices the wait at 4,500¢/truck-hour (`:74-85`, `:30`) and is posted to cash at `settle_elevator` when `queueCostCents > 0` (`src/farmbench/tools/registry/logistics.ts:899-919`), and in `sell_spot` (`src/farmbench/tools/registry/markets.ts:579-609`).
- A real deferral gate exists: `settle_elevator` returns `DELIVERY_DEFERRED` when `throughput.deferredOfferedBu > 1e-9` (`logistics.ts:658-671`), and `sell_spot` has the same gate (`markets.ts:499-513`).
- `elevatorQueueWaitHours` (`:379-392`) is exercised in the live tools at `logistics.ts:376-380,654-657`; tests pin the arithmetic (`tests/unit/engine/physical-delivery-hauling.test.ts:113-122`).

## What is broken or missing for an AI agent

- **The queue is self-referential and normally empty.** At haul, `queuedBu = Math.max(0, booked - bushels)` (`logistics.ts:374`), where `booked` is today's booking for `dest`; a booking that exactly covers the haul leaves zero. At settle, `queuedBu = max(0, bookedDeliveryBu(...) - quantity)` (`:643-652`) measured **after** `haul_load` consumed those bookings (`:381-402`), so it is zero again. Probe: both haul and settle reported `queuedBu:0, queueWaitHours:0, queueIdleCents/queueCostCents:0`. Queue wait therefore rarely delays settlement.
- **Capacity equals the daily cap.** Unloading capacity (500 × 10 = 5,000 bu) equals `ELEVATOR_DAILY_BU_CAP`, so a single day's legal booking can never itself produce `deferredOfferedBu > 0`; a deferral needs a bigger offered lot than a single booking can supply, which the cap prevents. The headline "queue wait" is effectively unreachable in a well-formed single-day booking.
- **Freight-side queue idle is notice-only.** `haul_load` computes `queueIdleCents` (`:380`) and returns it in `data` (`:461`) but does **not** post a ledger entry for it — only freight is posted (`:421-447`). The agent sees a number that never moves cash until a separate settlement path charges it.
- `elevatorQueueThroughput` keeps no queue in `FarmState`; there is no persisted receiving backlog, so "queue depth" cannot accumulate across days or buyers (F-03).

## How to fix

- Model a real buyer backlog on the state seam keyed by destination and day; have `schedule_delivery` add to it, `haul_load`/`settle_elevator` consume it, and `rankHaulDestinations` read it, so freight and wait bind a booked haul instead of being recomputed from own bookings.
- Post the `queueIdleCents` computed at `haul_load` to the ledger (debit marketing, credit cash) so a reported wait has a real cash consequence at the moment it is incurred, not only at settlement.
- Add a `queueWaitHours`/`queuedBu` read to observation so an agent can rank by congestion before booking, and add a seeded fixed-day test that a deliberately overbooked queue returns `DELIVERY_DEFERRED` and debits cash.

## Evidence

- Source: `elevator.ts:26-30,74-85,126-151,379-432,435-511`; `logistics.ts:343-402,421-447,458-470,643-671,899-919`; `markets.ts:481-513,579-609`; `tests/unit/engine/physical-delivery-hauling.test.ts:113-122`.
- Fixed-seed probe (`--seed 1`, this run): `haul_load` with an exact 5,000 bu booking → `freightCents:19980`, `queuedBu:0`, `queueWaitHours:0`, `queueIdleCents:0`; `settle_elevator` for a 1,000 bu elevator lot → `queueWaitHours:0`, `queueCostCents:0`. Both tool calls `OK`. Probe ran successfully (EIO caveat F-12).
