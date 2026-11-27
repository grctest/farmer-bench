# Stage 7 — Reserve failure

Below-reserve and outbid failures are explicit and pre-mutation, and they now include a `suggestedBidCents` for a one-step retry. The residual issue is that the loss is not persisted, so the agent cannot confirm it after the invoke boundary.

## What works

- A bid below `reserveCents` returns `AUCTION_BELOW_RESERVE` with `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'`, the bid, the reserve, the engine quote and `suggestedBidCents` (`src/farmbench/tools/registry/land-auctions.ts:329-345`). [[lat.md/tool-domains#Result codes]]
- An outbid result returns `AUCTION_OUTBID` with `rejectionCode: 'BID_OUTBID_BY_NEIGHBOUR'`, the top neighbour id/bid and a suggested bid at least matching it (`:380-404`; threshold at `src/farmbench/engine/lease-engine.ts:745-759`).
- Both failure paths return a `rejectedState` that only stamps `lastAuctionYearIndex`/`lastAuctionDay` (`:321-328`) — no land, lease, cash, field or structure mutation occurs.
- Window failures (`AUCTION_NOT_OPEN` / `AUCTION_CLOSED`) and already-won/withdrawn lots are rejected before reserve logic (`:237-262`).

## What is broken or missing for an AI agent

- **F-07:** no losing lot record is appended, so `get_land_auctions` continues to synthesize the lot from its window (`land-auctions.ts:133-162`) and the agent cannot read back that it lost or why.
- The engine reserve for a rent lot is ~8,900c/ac but the observation still advertises 28,000c/ac (F-03), so the "suggested bid" can contradict what the agent was shown.
- For a sale lot, the per-acre alias produces a below-reserve rejection with a total-price suggestion that may look unreasonably large to the agent (F-08).

## How to fix

1. Append a `lost` lot record with `reason`, `bidCents`, `reserveCents` and `suggestedBidCents`, and expose it in `get_land_auctions`/observation.
2. Make the observation reserve match the clearing reserve.
3. Add a dispatcher test asserting zero state mutation on `AUCTION_BELOW_RESERVE`.

## Evidence

`src/farmbench/tools/registry/land-auctions.ts:237-262,321-345,380-404`; `src/farmbench/engine/lease-engine.ts:733-759`; `src/farmbench/tools/input-schema-fallbacks.json`. [[lat.md/tool-domains#Result codes]] Probe unavailable (EIO), see F-09.
