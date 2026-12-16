# Stage 2 — Processor path

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `send_to_processing` (`species`, integer `headCount`/`head`, optional `pickupDay`) and `manage_livestock action=processor_delivery` share capacity, welfare/weight acceptance, species pricing, receivable booking and pickup settlement?

## Trace

| Element | Value |
|---|---|
| Public tools | `send_to_processing` (`marketsToolEntries`, description at `markets.ts:1394`), `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts#manageLivestockDepth`), `manage_processor_queue` |
| Handler | `markets.ts` `send_to_processing` invoke → herd resolution (`herdId`, else first eligible species), head validation (positive safe integer), `pickupDay` validation, capacity check, `livestockSaleGate`, welfare acceptance, value removal, receivable scheduling; depth handler for the older verb |
| Engine | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (807), `#processorDailyCapacity`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500), `#processorSlotLedgerKey`/`#withProcessorSlotBooking`, `#processorDeliveryAcceptance` (welfare ≥ 50), `#processorPickupFromSale` (489)
| Pickup | scheduled `processing` item with `dueDay`/`dueYearIndex`; `src/farmbench/engine/market-system.ts#settleDueProcessing` (1131) called at `market-system.ts:550` in the Night pass pays the receivable once and removes the item
| Persisted state | processor slot ledger, scheduled pickup, receivable, head/value removal
| Observation | pickup risk (weather) in herd status
| Ledger/NAV | receivable booked on sale, cash at pickup; inventory lots for `process_livestock`
| Invariant | scheduled-item, livestock and ledger invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (species-specific pricing, gate parity); Observable pass; Settled pass; Repeatable pass.

## Gaps
- PA-2: the capacity check counts today's booked usage; a future `pickupDay` is not reserved, so multiple bookings for the same future day can exceed capacity, and the two processor verbs can each book against the same future day.
- PA-3: `pickupDay` has no upper bound (only `≥ clock.day`); `processorPickupFromSale` rolls the year by modulo, so a very large day silently maps to a distant year. The prior claim that the Night invariant rejects it was not re-derived.
