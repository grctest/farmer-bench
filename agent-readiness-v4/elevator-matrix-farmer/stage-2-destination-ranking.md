# Stage 2 — Destination ranking

Freight, handling fees and buyer rank must change the realized delivered price.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight` defines scale tickets, freight, queue, moisture dockage and rank-ordered buyers (`elevatorBuyerAlternatives`).

## What works now (source-verified)

- `src/farmbench/tools/registry/logistics.ts:428-442`: `haul_load` now calls `rankHaulDestinations` when `dest` is absent or `best` and selects `ranked[0].buyerId`; `:463-464` derives distance and freight; `:555` reports `rankedBuyerId`.
- `src/farmbench/tools/registry/logistics.ts:735-751`: settlement adds the buyer's `premiumCents + basisCents` per bushel to the market price — buyer economics now reach the cash posting.

## What is broken or missing now

- **F-03 (residual):** `settle_elevator` still lacks a first-class `dest` argument, so a caller cannot deliberately choose a worse/better buyer at settlement; `sell_spot` destination pricing was not re-probed. Ranking is consumed, but the "worse-ranked destination nets strictly less" guarantee is not fully established in current source.
- **F-08 residual:** `elevatorSettlementCents` is now the live settlement calculator (`logistics.ts:1110`, imported at `:33`), closing the v3 "dead settlement helper" gap via one-source pricing. `selectElevatorBuyer` is still barrel-only (`public/engine-markets.ts:40`, `public/engine.ts:814`) and the handling-fee constant is still duplicated (`crop-haul.ts:13`, `logistics.ts`).

## Exact fixes

1. Accept `dest` in `settle_elevator`, resolve that buyer's premium/basis, and post the ranked net revenue.
2. Wire `selectElevatorBuyer` into ranking and share one handling-fee constant (F-08 residual).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
