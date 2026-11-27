# Stage 6 — Marketing (crops-only)

**Stage verdict:** Partially functional.

**Scope:** Evening `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`; `scheduleHaulBooking` helper vs registered tools; freight, shrink, moisture dockage, liens and collections.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | source-verified | Registered tools. |
| Provider schema / aliases | `src/farmbench/providers/prompt.ts:113,121,152` | source-verified | Cheat-sheet names `scheduleHaul`, `lotId`, `crop`. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:230-247`, `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (330), `#rankHaulDestinations` (178) | source-verified | Delivery/slot booking. |
| Engine mutation | `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | Freight/dockage/price. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Haul orders complete. |
| Persisted state / invariants | `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (367) | source-verified | Completed-order terminal guard. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Slot/receivable views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Cash/receivable posted once. |

## Positive path

`sell_spot` with `scheduleHaul:true` books a haul booking through `scheduleHaulBooking`; elevator settlement uses `buildSettlementTicket` with freight/shrink/dockage, and `settledLotPriceCents` ignores caller prices.

## Negative / guard path

Spot sale rejects an undelivered lot without `scheduleHaul` (`markets-tool-sell-spot.ts:243`). However, when a completed haul order's crop settlement throws, `failCropSettlement` on a `complete` order raises the transition `TypeError` (CRP-01), so the full haul→elevator path is not safely recoverable. Limit-order Night fill behavior is source-verified only and not claimed here.

## Findings

- CRP-01 (Critical): completed-order settlement crash — [findings-and-fixes.md](findings-and-fixes.md).
