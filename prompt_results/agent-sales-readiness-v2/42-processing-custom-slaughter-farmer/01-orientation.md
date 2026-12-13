# Stage 1 - Orientation

Do observation and livestock reads expose processor slots, queue depth and
dressed-value terms?

## What works

- `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:2058-2066`)
  delegates to `manageProcessorQueue`
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98-148`), which
  reports `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis`,
  the accepted/queued plan and the overflow code from live state.
- `processorCapacityForState` (`src/farmbench/engine/livestock-processing.ts:146-176`)
  derives capacity from herd scale and persisted `processorDeliveryUsage` for
  the current day; caller capacity args are echoed as ignored
  (`registry-livestock-depth.ts:113-115`, `140-146`).
- `send_to_processing` returns the payout basis, carcass grade, welfare score,
  standing before/after, transport terms, remaining capacity and the scheduled
  receivable id (`markets.ts:1930-2000`).
- Processor standing is read from the shared buyer-standing authority
  (`markets.ts:1398-1401`), and the settlement lag is derived from its terms
  multiplier (`:1406-1409`).

## What is broken or missing

- **No dressed-value terms readout before sending.** The processor catalog
  entries expose no dressing share, price table or weight bounds; the agent
  learns the payout basis only from the post-sale response
  (`markets.ts:1930-1955`).
- **The queue read is not the queue.** `manageProcessorQueue` plans every
  current herd into slots from today (`registry-livestock-depth.ts:116-135`);
  it never reads the scheduled `processing` items that are actually in flight,
  nor their due days.
- **Future-day bookings are invisible.** The read shows only today's usage
  (`livestock-processing.ts:160-175`), while `processorSlotLedger` has entries
  per day (`:180-191`).

## How to fix

1. Publish processor dressing shares, product prices and weight bounds in the
   queue read.
2. Include scheduled `processing` items (head, due day, amount) in
   `manageProcessorQueue`.
3. Expose remaining capacity per upcoming day from `processorSlotLedger`.
