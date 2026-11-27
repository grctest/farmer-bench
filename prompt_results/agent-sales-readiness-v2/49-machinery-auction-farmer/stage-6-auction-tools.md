# Stage 6 — Auction tools

All three auction tools are exposed once, phase-safe and reachable through the dispatcher; the only caller-controlled monetary input is the reserve, which is a gate rather than a price.

## What works

- `auctionToolEntries` (`src/farmbench/tools/registry/machinery-auction.ts:25-428`) defines `list_machine_auction` (`:29-110`), `settle_machine_auction` (`:115-317`) and `relist_machine_auction` (`:321-427`), all phase `M/A/E`; it is spread into `machineryToolEntries` (`tools/registry/machinery.ts:634`) and `TOOL_REGISTRY` (`registry.ts:166`).
- Caller price safety: `input-schema-fallbacks.json#tools.list_machine_auction` exposes `machineId` and `reservePriceCents` but no hammer/price key; `settle_machine_auction` exposes `listingId`; `relist_machine_auction` exposes a reserve only. No handler reads a caller hammer price — all monetary values come from `auctionRealisedGrossCents`/`auctionSettlement`.
- `reservePriceCents` is validated as a safe non-negative integer at list (`:76-92`) and relist (`:364-380`), so a caller cannot pass an unsafe reserve.
- Domain `machinery` is dry-run eligible (`registry.ts:370-376,396`); a preview will run on cloned state.

## What is broken or missing for an AI agent

- **No `get_auction_quote` read tool.** The only quote source is the observation slice, whose seed/basis are wrong (Stage 1/2); the agent cannot preview the authoritative hammer before listing.
- **Reserve is still set blind relative to the realized hammer.** Even with the observation estimate fixed, the day-keyed noise means the number at settle can differ.
- `auctionToolEntries` does not check `MACHINE_IN_USE` at settle (Stage 3), and `lienSaleGuard` is inert.

## How to fix

- Add a read-only `get_auction_quote` that uses the run seed, `fullConditionValueCents`, current day (or listing day) and `auctionHammerWithReserve`, with a `machineId`/`reservePriceCents` key in the fallback schema.
- Pin the hammer to the listing day and re-check work-order binding at settle.

## Evidence

Source-verified: `machinery-auction.ts:25-428`; `registry/machinery.ts:634`; `registry.ts:166,370-376,396`; `input-schema-fallbacks.json#tools.list_machine_auction`, `#tools.settle_machine_auction`, `#tools.relist_machine_auction`. Runtime probe unavailable (F-07).
