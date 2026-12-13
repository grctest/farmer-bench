# Findings and fixes - 42 processing custom slaughter farmer

Verdict: **partial**. The send tool, acceptance gate, receivable posting and night settlement are real; but slot capacity is booked against the wrong day, refusals give no recovery tool, and the queue read is not the queue. Severities: **2 high, 5 medium, 4 low**. Source-only audit: runtime not re-probed.

## High

### H1 - Slot capacity is booked against the send day, not the pickup day
- Evidence: `send_to_processing` plans slots for `requestedPickupDay` but subtracts today's usage (`src/farmbench/tools/registry/markets.ts:1559-1571`;
  `src/farmbench/engine/livestock-processing.ts:146-176`), checks acceptance against today's booked head (`markets.ts:1715-1720`), and books the ledger on `state.clock.yearIndex/day` (`:1905-1911`).
- Effect: two deliveries into the same future day can exceed the daily capacity.
- Fix: read/book `processorBookedHead` and `withProcessorSlotBooking` for `slot.slotDay`.

### H2 - Delivery refusals carry no enabling tool
- Evidence: `NO_DELIVERY_SLOT` (`markets.ts:1578-1592`) and `DELIVERY_REJECTED` (`:1727-1750`) omit `enablingTool`, unlike `NOT_READY` (`:1534-1540`).
- Fix: add `enablingTool: 'get_processor_queue'` (and the transport/herd tool where relevant).

## Medium

### M1 - The reported welfare multiplier is not the applied one
- Evidence: payout uses `transportOutcome.payoutMultiplier` (`markets.ts:1779-1785`), which is `welfarePremiumMultiplier * transport.payoutMultiplier` (`livestock-processing.ts:1118-1152`); the response labels `deliveryAcceptance.priceMultiplier` (`1 + welfarePremium`, `:1000-1006`) as `welfareMultiplier` (`markets.ts:1958-1961`).
- Fix: settle and report one multiplier.

### M2 - `get_processor_queue` is a hypothetical plan, not the queue
- Evidence: `manageProcessorQueue` plans all current herds from today (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98-148`); scheduled `processing` items and the slot ledger are not read.
- Fix: build the read from scheduled items + `processorSlotLedger`, keep the plan as a projection.

### M3 - Processor capacity derives from current herd scale
- Evidence: `processorDailyCapacity` = 60% of total herd head, capped 500, floored at largest herd (`livestock-processing.ts:75-97`), read from `state.livestock` (`:146-176`). Sending animals shrinks capacity.
- Fix: derive capacity from the processor catalog or a fixed published constant.

### M4 - Dressing yield applies to only three species
- Evidence: feedlot 0.62, swine 0.74, broiler 0.72 (`markets.ts:1650-1662`); sheep is flat 20,000 × grade (`:1663-1665`), layers flat per head (`:1659-1662`), beef/dairy cull quote (`:1669-1675`).
- Fix: apply weight × dressing to every species or publish the exception table in the queue read.

### M5 - No receivable readout and no settlement notice
- Evidence: the send returns `scheduledId`/`payoutCents` (`markets.ts:1930-1950`); `settleProcessingItems` (`src/farmbench/engine/market-system.ts:1154-1190`) posts cash silently and removes the row.
- Fix: add an outstanding-receivables read and a settlement notice.

## Low

### L1 - `settleDueProcessing` is not exported
- Evidence: private helper (`market-system.ts:1141`), live caller `:553`.
- Fix: export it or a test seam.

### L2 - `horizonDays` is not validated in the queue read
- Evidence: `numberArg` at `registry-livestock-depth.ts:132`; the planner throws on an invalid horizon (`livestock-processing.ts:822-825`).
- Fix: validate before calling.

### L3 - Two slot counters can drift
- Evidence: `processorDeliveryUsage` and `processorSlotLedger` are both written (`markets.ts:1898-1914`) and the latter falls back to the former (`livestock-processing.ts:193-218`).
- Fix: keep one counter with a migration for legacy keys.

### L4 - The success payload omits the chosen herd id
- Evidence: `herd` is resolved at `markets.ts:1470-1500`; the payload (`:1930-2000`) names `species` only.
- Fix: return `herdId`.
