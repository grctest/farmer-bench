# Stage 6 - Marketing

Goal: Evening spot sales, elevator settlement, forward contracts, limit orders, slots, haul bookings, redirects; freight/shrink/moisture dockage/liens/collections.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery` | committed-artifact |
| Reachable | pass | spot needs a lot and an open market; haul needs a same-day `schedule_delivery` booking; `sell_product` on a raw crop returns a unit-aware redirect | committed-artifact |
| Executed | pass | `sellSpotToolEntries` resolves the lot and calls `sellSpotLot`; `settle_elevator` ignores caller price/basis/premium (echoed in `ignoredArgs`) | source-verified (partial) + committed-artifact |
| Effective | **partial** | when no `lotId` is passed, the preflight safety check runs on the first same-crop inventory lot, while settlement resolves the delivery-preferred lot; both are gate-checked, but the preflight can reject or pass for a different lot than the one settled | source-verified (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:287-300` preflight vs `:402-420` settlement) |
| Observable / recoverable | pass | elevator matrix ranks buyers; ignored arguments are echoed; standing penalties for window misses | committed-artifact |
| Settled / durable | pass | settlement ticket id is a persisted replay key; one cash posting per ticket | committed-artifact |

## Trace

- Tools: `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`.
- Owner symbols: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Night caller: limit-order settlement, delivery-window misses.
- Invariants: lien sale guard, reserved (crop-share/haul) quantity.
- Ledger/NAV: cash or receivable, inventory down.

## Findings

- **CRO-02 (Low)** preflight and settlement can resolve different lots when `lotId` is omitted. See `findings-and-fixes.md`.
- **CRO-03 (Low)** a mixed bushel/pound crop without a lot id gets a redirect based on `lots[0].unit`, which can describe a different lot than the caller intends.
