# Stages 1-2: Orientation and Send tool

## Stage 1 — Orientation

Design intent: [[lat.md/livestock]] and [[lat.md/livestock-systems]] ("Movement, processing, and reportables") say processor slots, queue depth and dressed-value terms are readable before a delivery.

| Field | Trace |
|---|---|
| Public tool/action & schema | `get_processor_queue` (read-only, phase `*`), tools/registry/markets.ts:1938-1946. Optional `horizonDays`. Returns `accepted`, `queued`, `capacityUsed`, `dailyCapacity`, `deferredHead`, `overflow`, `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis`. |
| Registration / availability | Registered in `marketsToolEntries`; no prerequisite. |
| Handler | `manageProcessorQueue` (tools/livestock/registry-livestock-depth.ts:97-137). |
| Engine mutation | None (projection). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Reads `state.livestock`, `processorCapacityForState` (engine/livestock-processing.ts:146). |
| Observation/alert | The read tool itself; `send_to_processing` data also reports `usedToday`, `remainingToday`, `capacityBasis`. |
| Ledger/NAV settlement | n/a |
| Source symbol | tools/livestock/registry-livestock-depth.ts:97 |
| Evidence class | source-verified |

## Stage 2 — Send tool

Design intent: [[lat.md/livestock-systems]] says `send_to_processing` is the carcass-delivery path; it removes head only after the shared sale gate, prices by species/grade, and books a pickup-day receivable.

| Field | Trace |
|---|---|
| Public tool/action & schema | `send_to_processing` (phase `M/A/E`), tools/registry/markets.ts:1304-1879. Args: `headCount`, `species`, optional `herdId`, `pickupDay`, `transportCondition`/`transport`, `transportHours`/`hours`. |
| Registration / availability | Markets tool group, no extra predicate. |
| Handler | tools/registry/markets.ts:1310. |
| Engine mutation | `livestockSaleGate` (:1419); `removeHeadAndValue` (:1738, engine/livestock-value.ts:142); appends herd movement; appends a scheduled `processing` item (:1758-1768); posts `receivables` debit / `livestock_sales` credit plus book-value entries (:1769-1788); updates `processorDeliveryUsage` and `processorSlotLedger` (:1811-1823); records welfare reputation (:1790). |
| Scheduler/Night caller | The receivable is collected by `settleDueProcessing` on Night (engine/market-system.ts:437, :1004). |
| Persisted state & invariants | `state.livestock`, `state.scheduled`, `state.ledger`, `finance.cashCents`, `extendedSystems.processorDeliveryUsage`, `extendedSystems.processorSlotLedger`. |
| Observation/alert | Explicit codes: `DELIVERY_REJECTED` (:1652), `NO_DELIVERY_SLOT` (:1490), `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `INVALID_SALE`. |
| Ledger/NAV settlement | Receivable at send; cash at pickup (stage 7). |
| Source symbol | `send_to_processing` tools/registry/markets.ts:1304 |
| Evidence class | source-verified |

Result: the send tool mutates herd and delivery state and is not a no-op.
