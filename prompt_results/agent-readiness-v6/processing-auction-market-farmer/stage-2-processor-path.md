# Stage 2 - Processor path

Do `send_to_processing` and `manage_livestock action=processor_delivery` share capacity/economics, honour requested-day capacity, finite daily usage, welfare/weight acceptance, species pricing and receivable booking?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | two distinct registered entries |
| Reachable | Pass | gate, buyer standing, head and pickup day validated |
| Executed | Pass | handlers call the shared capacity helper |
| Effective | Pass | price/grade derived from herd state; caller weight ignored |
| Observable/recoverable | Pass | `NO_DELIVERY_SLOT`, `INSUFFICIENT_INVENTORY`, gate codes are specific |
| Settled/durable | Pass | receivable scheduled once; slot ledger persists |
| Repeatable | Pass | daily slots replenish |

## Trace

- **Tool/schema:** `send_to_processing` (`species`, integer `headCount`, optional `herdId`, optional `pickupDay`); `manage_livestock action=processor_delivery`.
- **Registration/availability:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (order 66); `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (`processor_delivery` at `:501`).
- **Handler:** `send_to_processing` invoke (`markets.ts:1310`); `manageLivestockDepth`.
- **Engine mutation:** `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `postLedgerEntry`; `processorPickupFromSale` schedules the receivable.
- **Scheduler/Night caller:** `src/farmbench/engine/market-system.ts#settleDueProcessing` at `market-system.ts:437`.
- **Persisted state/invariants:** processor slot ledger (`processorSlotLedgerKey`), scheduled receivable items, inventory lots.
- **Observation/alert:** processor queue view; pickup risk.
- **Ledger/NAV:** carcass/cull receivable then cash on pickup; `cullSettlementCents` is the shared breakdown.
- **Source symbols:** `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` (`:75`), `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500), `#processorDeliverySlots` (`:806`), `#processorPickupFromSale` (`:488`); `src/farmbench/engine/market-system.ts#settleDueProcessing` (`:1004`).
- **Evidence class:** source-verified.

## Assessment

Functional. Both processor handlers reach the same capacity/slot helpers (confirmed by the resolved note and the shared helper existence), requested-day capacity is finite and persisted, and the carcass path prices from persisted herd weight/grade rather than a caller weight (`markets.ts:1515-1640`). `send_to_processing` accepts `herdId`, so the still-open PA-01 claim is refuted in current source. Enhancement pass: the two handler paths are **not** at parity on product-lot safety checks or on welfare-violation recording (NEW-01), and `pickupDay` is unbounded so a far-future pickup persists `dueDay > 365` (NEW-02) - see [findings-and-fixes.md](findings-and-fixes.md).
