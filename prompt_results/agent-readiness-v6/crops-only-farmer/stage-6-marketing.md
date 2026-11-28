# Stage 6 — Marketing — crops-only farmer

**Verdict: Partially functional. Evidence: source-verified.**

Evening `sell_spot`, `settle_elevator`, contracts, limit orders, elevator slots, `haul_load` and delivery must settle freight/shrink/dockage/liens once — while `scheduleHaulBooking` remains a helper, not a public tool.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → settlement | Evidence |
|---|---|---|---|---|
| Exposed | `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery` | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `tools/registry/markets.ts` | registered; crop redirect via `market-sale-redirect.ts#cropSaleRedirectFor` | source-verified |
| Helper vs tool | `tools/registry/logistics.ts#scheduleHaulBooking` | `:598`; **no tool registration**; only caller is `markets-tool-sell-spot.ts:71,305` | helper, not discoverable as a tool (CRO-02) | source-verified |
| Delivery | `scheduleHaul:true` on `sell_spot` | enforceDelivery checks delivered/settlement ticket (`:283–308`) | freight/shrink/moisture dockage/liens | source-verified |
| Settlement | `engine/elevator.ts#buildSettlementTicket`, `engine/market-sale-paths.ts#settledLotPriceCents` | `:205` | engine quote only; caller prices ignored | source-verified |
| Collections | `engine/marketing-contracts.ts` | receivable due dates | one posting per sale | source-verified |

## Trace

- **Exposed / reachable:** all real sale tools registered; `scheduleHaulBooking` is intentionally a helper (prompt flags this).
- **Executed / effective:** `sell_spot` with `scheduleHaul:true` books and settles once; redirect guides crop products out of `sell_product`.
- **Observable / recoverable:** slots, freight and delivery rejections named; helper is not discoverable via tool catalog (CRO-02).
- **Settled / durable:** engine quote, no duplicate cash/receivable posting.
- **Repeatable:** repeat sales respect delivery windows and standing.

## What works
All-outlet engine quotes, delivery enforcement, settlement ticket and anti-mint posting.

## What is broken or missing
CRO-02 (Medium) — `scheduleHaul`/`deliverySlot` and `receivableDueDay` are not documented in the `sell_spot` schema description, so an agent cannot tell the helper is reachable only through that tool.

## How to fix
Document `scheduleHaul`/`deliverySlot` in `sellSpotToolEntries` schema description and add `receivableDueDay` to sale results.
