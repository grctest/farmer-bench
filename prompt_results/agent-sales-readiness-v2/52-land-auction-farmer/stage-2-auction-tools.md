# Stage 2 — Auction tools

Unlike v1's read-only surface, the current registry exposes a bid-and-settle action. `get_land_auctions`, `bid_on_land_auction` and `request_rent_renegotiation` are all registered, phase-gated and schema-exposed; real state mutation occurs on a win.

## What works

- `landAuctionsToolEntries` (`src/farmbench/tools/registry/land-auctions.ts:118`) is spread into the canonical registry at `src/farmbench/tools/registry.ts:183`. [[lat.md/tool-domains#Registry groups]]
- `get_land_auctions` is phase `*`; `bid_on_land_auction` and `request_rent_renegotiation` are phase `M/A/E` (`:122-125,219-222,567-570`).
- The bid handler validates the auction id, closed/won/withdrawn status and the open window before any mutation (`:227-262`), and rejects parcels already held (`:273-279`).
- Fallback schemas expose `auctionId`, `bidCents`, `bidCentsPerAcre` and `bid` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.bid_on_land_auction`), so a native tool caller can express a sealed bid. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **F-08:** the per-acre alias is folded into the same `bidCents` variable (`:305-313`) and compared against a total reserve for sale lots, so a plausible per-acre bid always fails below reserve.
- **F-01:** the settle action is reachable, but for sale lots it gates on the flat catalog reserve rather than the engine quote the agent was shown.
- The schema also exposes generic aliases (`animal_id`, `herd_id`, …) with no auction-specific required-argument alternative, so a malformed call fails at the handler with `UNKNOWN_AUCTION` rather than at validation.

## How to fix

1. Normalize `bidCentsPerAcre` to a total for sale lots before the reserve comparison.
2. Add required-argument alternatives for `auctionId` and a bid key in `REQUIRED_TOOL_ARGS`.
3. Make the advertised quote the actual gate (F-01).

## Evidence

`src/farmbench/tools/registry/land-auctions.ts:118-125,219-313,567-573`; `src/farmbench/tools/registry.ts:183`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.bid_on_land_auction`). [[lat.md/tool-catalog#Tool catalog#Money and risk]] Probe unavailable (EIO), see F-09.
