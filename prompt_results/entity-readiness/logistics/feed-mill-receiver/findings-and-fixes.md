# Findings and fixes - feed-mill receiving destination

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**.

## FM-01 - `feed_mill` cannot be ranked or quoted by the matrix

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations:443-537` (candidates from `context.catalog.markets.channels`), `getElevatorMatrix:849-864` (requested dest must be ranked), `src/farmbench/catalog/data/markets/markets.json` (no `feed_mill` channel), `receiving.json:26-30` (the band exists).
- **Why it matters:** The feed mill is a first-class receiving destination for capacity and distance, and `schedule_delivery dest=feed_mill` accepts it, but the matrix - the documented discovery surface - can neither rank it nor answer a direct query about it. An agent that starts from the matrix will never learn the receiver exists.
- **Exact fix:** Add a `feed_mill` market channel row (channel type `contract` or `direct`, crop ids for the feed crops, delivery slots and premium), or extend `rankHaulDestinations` to union receiving-band keys into the candidate set with a neutral price. Keep `canonicalDeliveryDest` as the single key.
- **Positive regression:** `get_elevator_matrix dest=feed_mill` returns an offer with its 6,000 bu band and 24 km distance.
- **Negative regression:** An unknown destination still returns `VALIDATION_ERROR` listing the available buyers.

## FM-02 - Remaining capacity omits competitor occupancy

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu:154-169` vs the booking gate `:686-703` and `:1354-1387`.
- **Why it matters:** The gate refuses a booking when farm + rival bushels exceed the band, but the matrix's `remainingCapacityBu` subtracts only farm bushels. Under rival load the matrix advertises room that the next booking will refuse with `SLOT_FULL`, stranding the second truck the audit is about.
- **Exact fix:** Subtract `competitorQueueBuForDay(state, day)` (clamped at zero) in `remainingReceivingBu`, or publish both `farmRemainingBu` and `netRemainingBu` and rank on the net value.
- **Positive regression:** With rival slots fully occupying the feed-mill day, the matrix shows zero remaining and ranking excludes it.
- **Negative regression:** With no rival slots, the value equals capacity minus farm bookings.

## FM-03 - Receiving bands are bound to a module-level import

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/logistics.ts:3` (`import receivingBands from ... receiving.json`), `:120-126`, `receivingCapacityBu:136-145`.
- **Why it matters:** The `catalog` argument only gates a truthiness branch; the band map is fixed at module load. A run or test with a different receiving catalog in the same process cannot change capacity, so the catalog argument is a false authority.
- **Exact fix:** Build the band map from the invocation's `catalog.grainHandling` (or the loaded bundle) on each call, falling back to the shipped JSON constants.
- **Positive regression:** A catalog with feed_mill at 1,000 bu/day yields 1,000 in the matrix and the gate.
- **Negative regression:** The shipped catalog yields the same 6,000 as today.

## FM-04 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** `src/farmbench/catalog/data/grain-handling/receiving.json` (estimate/low); no fixed-seed season.
- **Why it matters:** The value of routing to the feed mill versus the elevator depends on premium, freight and queue time, none of which has a run result.
- **Exact fix:** Run a fixed-seed 365-day season hauling to each receiver and record net revenue and queue cost.
- **Positive regression:** The feed mill shows a higher net revenue than the elevator at equal distance in a congested seed.
- **Negative regression:** A seed with a low feed premium shows no advantage without a harness fault.
