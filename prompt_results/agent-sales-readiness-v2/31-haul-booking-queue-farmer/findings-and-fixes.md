# Findings and fixes - 31

Severity counts: **Critical 0, High 0, Medium 1, Low 2.**

Enhanced counts unchanged: **Critical 0, High 0, Medium 1, Low 2.** Dispositions: 2 confirmed, 1 corrected, 0 invalidated, 0 new.

Summary: booking cap, ranking, haul, miss sweep and standing are live. Queue wait is economic, not temporal; one stale cap reference; one standing-bonus finding whose scope was too broad.

## H31-1 - Queue wait is a cash cost, never a settlement delay (Medium)

- **Evidence class:** source-verified.
- **Where:** `elevatorQueueThroughput` [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] 577-614; consumers `elevatorBuyerAlternatives` elevator.ts:656-662, `haul_load` logistics.ts:1067-1071, `settle_elevator` 1568-1576. All use `queueWaitHours` only through `queueIdleCostCents`.
- **Why it matters:** the lens is "queue wait"; an agent is charged for the wait but its grain is not actually delayed by it. The only temporal effect is `DELIVERY_DEFERRED` when the day's unloading capacity is exhausted.
- **Exact fix:** either (a) document queue wait as a priced idle cost in [[lat.md/marketing-channels.md#Elevator and freight]], or (b) implement the delay: push the work order's completion/settlement tick by `ceil(queueWaitHours / operatingHoursPerDay)` days. Prefer (a) unless a delay is intended.
- **Positive regression:** a day with a deep queue either completes the haul later (b) or reports `queueIdleCents > 0` and `queueWaitHours > 0` with an unchanged completion day (a), consistent with the doc.
- **Negative regression:** an empty queue yields zero idle cost and no deferral.

Re-verified: `elevatorQueueThroughput` elevator.ts:577-614; `queueWaitHours` consumers are idle-cost/reporting only (elevator.ts:662, logistics.ts:1071 and 1576, markets-tool-sell-spot.ts:788), while the real temporal block is `DELIVERY_DEFERRED` when capacity is exhausted (logistics.ts:1577-1590, markets-tool-sell-spot.ts:703-717). (source-verified)

## H31-2 - Prompt/doc references 5,000 bu as the binding cap (Low)

- **Evidence class:** source-verified.
- **Where:** `ELEVATOR_DAILY_BU_CAP` logistics.ts:110; real limit `receivingCapacityBu` 135-144 from `BUYER_RECEIVING_CAPACITY_BU` 119-125.
- **Why it matters:** an agent planning around 5,000 bu/day may over- or under-book: the actual band is per receiving key and can differ.
- **Exact fix:** update the doc/description to say "per-buyer catalog receiving band; 5,000 bu is the fallback for unknown destinations", and keep `get_elevator_matrix` as the authoritative read.
- **Positive regression:** `get_elevator_matrix` `remainingBu` for each key equals band minus booked.
- **Negative regression:** booking above a key's band returns `SLOT_FULL` with `capacityBu` equal to the band, not 5000.

Re-verified: logistics.ts:110 (5000 fallback), 119-144 (per-buyer catalog band with fallback), 153-191 (readouts), 1310-1342 (`SLOT_FULL` booking gate). (source-verified)

## H31-3 (Low, corrected) - On-time standing bonus branch is unreachable

- **Evidence class:** source-verified.
- **Where:** `deliveryWindowStandingDelta` [[src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta]] line 203 (`daysLate === 0 -> 2`); callers market-system.ts:920-922 and markets-tool-sell-spot.ts:845 only pass `daysLate` for a missed/late window.
- **Why it matters:** the documented +2 for on-time delivery never pays through these paths, so an agent cannot earn standing by delivering on time (only lose it).
- **Exact fix:** call the helper with `daysLate = 0` on a successful on-time delivery (e.g. after `haul_load`/`settle_elevator` when the booking window is met) and clamp the result, or remove the +2 branch and document that standing is penalty-only.
- **Positive regression:** an on-time hauled delivery raises the buyer's standing by 2 (clamped 0..100).
- **Negative regression:** a late delivery still applies `-min(15, 5+ceil(daysLate))`.

**Correction (enhancement pass):** the claim holds only for the elevator and spot paths. There is a third caller: the co-op delivery path at community.ts:768-770 sets `const daysLate = missed > 0 ? 1 : 0;` and calls `deliveryWindowStandingDelta(daysLate)`, so a clean co-op delivery does pay +2 (to `COOP_DELIVERY_BUYER_ID`, mirrored to the co-op neighbour at community.ts:813-817). The +2 branch is therefore reachable in the codebase, just not through the elevator/spot paths this report's lens covers. Severity stays Low.

## Enhancement pass summary

- H31-1: **Confirmed** (Medium) - queue wait is priced as idle cost; settlement is not delayed by it.
- H31-2: **Confirmed** (Low) - per-buyer catalog band is the real cap; 5,000 is the fallback.
- H31-3: **Corrected** (Low) - unreachable in elevator/spot paths, but reachable via the co-op delivery caller (community.ts:768-770).
- Counts: 2 confirmed / 1 corrected / 0 invalidated / 0 new.
