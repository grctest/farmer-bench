# Stage 5 — Shrink and fees

Check: Trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the settlement ticket and net cash.

## What works

`elevatorScaleShrink` (`src/farmbench/engine/elevator.ts:227-264`) returns `paidQuantityBu = quantity - shrink` above the drying gate; `elevatorDryingFeeCents` (`:185-219`) charges the catalog rate per point (default 8c/bu, `:26`). Both are live: `sell_spot` reads the handling profile (`markets-tool-sell-spot.ts:382-393`), computes fee/shrink (`:448-478`) and passes them into `sellSpot` (`:613-635`). `sellSpotLot` multiplies `paidQuantity x settlementPrice`, subtracts the fee and posts `storage`/`crop_sales` ledger lines (`markets.ts:857-910`). [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

The ticket line `moisture_shrink` is produced by `buildSettlementTicket` (`elevator.ts:876-888`) only when callers supply `shrinkQuantityBu`; the `sell_spot` receipt reports `dryingFeeCents`, `shrinkQuantityBu` and `paidQuantity` separately (`markets-tool-sell-spot.ts:785`) rather than a full ticket object.

## How to fix

Have `sell_spot` return `buildSettlementTicket` output alongside its existing fields so shrink, drying and grade haircut reconcile in one receipt.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
