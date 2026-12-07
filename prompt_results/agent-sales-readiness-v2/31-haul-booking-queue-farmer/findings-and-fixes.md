# Findings and fixes - 31

Severity counts: **Critical 0, High 0, Medium 1, Low 2.**

Summary: booking cap, ranking, haul, miss sweep and standing are live. Queue wait is economic, not temporal; one stale cap reference; one dead positive standing branch.

## H31-1 - Queue wait is a cash cost, never a settlement delay (Medium)

- **Evidence class:** source-verified.
- **Where:** `elevatorQueueThroughput` [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] 577-614; consumers `elevatorBuyerAlternatives` elevator.ts:656-662, `haul_load` logistics.ts:1067-1071, `settle_elevator` 1568-1576. All use `queueWaitHours` only through `queueIdleCostCents`.
- **Why it matters:** the lens is "queue wait"; an agent is charged for the wait but its grain is not actually delayed by it. The only temporal effect is `DELIVERY_DEFERRED` when the day's unloading capacity is exhausted.
- **Exact fix:** either (a) document queue wait as a priced idle cost in [[lat.md/marketing-channels.md#Elevator and freight]], or (b) implement the delay: push the work order's completion/settlement tick by `ceil(queueWaitHours / operatingHoursPerDay)` days. Prefer (a) unless a delay is intended.
- **Positive regression:** a day with a deep queue either completes the haul later (b) or reports `queueIdleCents > 0` and `queueWaitHours > 0` with an unchanged completion day (a), consistent with the doc.
- **Negative regression:** an empty queue yields zero idle cost and no deferral.

## H31-2 - Prompt/doc references 5,000 bu as the binding cap (Low)

- **Evidence class:** source-verified.
- **Where:** `ELEVATOR_DAILY_BU_CAP` logistics.ts:110; real limit `receivingCapacityBu` 135-144 from `BUYER_RECEIVING_CAPACITY_BU` 119-125.
- **Why it matters:** an agent planning around 5,000 bu/day may over- or under-book: the actual band is per receiving key and can differ.
- **Exact fix:** update the doc/description to say "per-buyer catalog receiving band; 5,000 bu is the fallback for unknown destinations", and keep `get_elevator_matrix` as the authoritative read.
- **Positive regression:** `get_elevator_matrix` `remainingBu` for each key equals band minus booked.
- **Negative regression:** booking above a key's band returns `SLOT_FULL` with `capacityBu` equal to the band, not 5000.

## H31-3 - On-time standing bonus branch is unreachable (Low)

- **Evidence class:** source-verified.
- **Where:** `deliveryWindowStandingDelta` [[src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta]] line 203 (`daysLate === 0 -> 2`); callers market-system.ts:920-922 and markets-tool-sell-spot.ts:845 only pass `daysLate` for a missed/late window.
- **Why it matters:** the documented +2 for on-time delivery never pays through these paths, so an agent cannot earn standing by delivering on time (only lose it).
- **Exact fix:** call the helper with `daysLate = 0` on a successful on-time delivery (e.g. after `haul_load`/`settle_elevator` when the booking window is met) and clamp the result, or remove the +2 branch and document that standing is penalty-only.
- **Positive regression:** an on-time hauled delivery raises the buyer's standing by 2 (clamped 0..100).
- **Negative regression:** a late delivery still applies `-min(15, 5+ceil(daysLate))`.
