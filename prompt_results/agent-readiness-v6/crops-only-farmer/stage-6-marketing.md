# Stage 6 — Marketing

**Question:** Do `sell_spot` (with `scheduleHaul`), `settle_elevator`, contracts, limit orders, elevator slots and haul loads settle freight/shrink/dockage/liens with engine-authoritative prices and no duplicate postings?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `sellSpotToolEntries` registered | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` spread into `marketsToolEntries` (`tools/registry/markets.ts:217`) | source-verified | Pass |
| `scheduleHaulBooking` is a helper, not a registered tool | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` line 598; no `name: 'scheduleHaulBooking'` registration | source-verified | Pass |
| Crop products redirect from `sell_product` | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` line 22; `markets.ts:717` | source-verified | Pass |
| `settle_elevator` ignores caller prices | `lat.md/tool-catalog.md` line 39 (`ignoredArgs` for price/basis/premium) | source-verified | Pass |
| Settlement price is engine-derived | `engine/market-sale-paths.ts#settledLotPriceCents` line 205; used by `markets.ts:592`, `market-channels.ts:933`, specialty/logistics | source-verified | Pass |
| Elevator ticket includes freight/dockage/lien | `engine/elevator.ts#buildSettlementTicket` line 871; `rankHaulDestinations` (`logistics.ts:435`) | source-verified | Pass |
| Contracts are state-valid and dated | `lat.md/agent-readiness.md` v2 pass: HTA/basis/min-price contracts state-valid `pricingVariant` | source-verified | Pass |
| Collected receivables reconcile | `postLedgerEntry` and market-system Night settlement | source-verified | Pass |

## Trace

- **Public tools:** `sell_spot` (with `scheduleHaul:true`), `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`, `get_market_report`, `sell_product` (redirect).
- **Handler:** `sellSpotToolEntries` consumes a graded lot, calls `scheduleHaulBooking` internally when requested, computes price via `settledLotPriceCents`, and posts cash/receivable once.
- **Engine mutation:** inventory decrement, cash/receivable posting, buyer standing, contract/delivery records.
- **Night caller:** market system settles limit orders and delivery-window misses (`engine/market-system.ts`).
- **Observation:** `get_elevator_slots`, market report rhythm, sale result with `ignoredArgs`.
- **Ledger/NAV:** balanced posting; buyer standing affects future quotes; liens gate elevator settlement.

## What works

All caller price keys are ignored at every crop outlet; the same `settledLotPriceCents` authority is used by spot, elevator, specialty, direct and logistics paths. The crop redirect from `sell_product` is unit-aware (`['sell_spot','settle_elevator']` for bushel-only lots), so a crop-only agent is guided to the right tool instead of a `NOT_FOUND` dead end.

## What is broken or missing

`scheduleHaulBooking` is not a tool; an agent that tries to call it directly gets no registration. The single documented path is `sell_spot` with `scheduleHaul:true`, and this prerequisite is not visible in the tool name or its schema description. Collection timing for receivables is not published in the sale result.

## Fix

Add `scheduleHaul` and `deliverySlot` to the `sell_spot` schema description with an explicit note that `scheduleHaulBooking` is internal, and add `receivableDueDay` to every sale result.

## Regression scenarios

- **Positive:** `sell_spot` with `scheduleHaul:true` books a load, settles at the engine quote and posts one cash entry.
- **Negative:** a caller supplies `priceCentsPerBu: 9999`; the key is echoed in `ignoredArgs` and cash matches the engine quote.
