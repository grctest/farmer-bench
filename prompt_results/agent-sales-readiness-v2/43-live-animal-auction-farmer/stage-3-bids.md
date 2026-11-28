# Stage 3 — Bids

**Works (source-verified).** The live auction tool builds a sealed-bid ladder with `auctionBidsForState(gate.state, {head, priceCentsPerHead: baseCentsPerHead, seedDraws})` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:366-370`) and feeds `auctionLadder.bids` into `auctionSale` (`:375-383`). Bids are seed-derived and the winning bid is the highest (with deterministic tie-break by bidder id, `engine/livestock-processing.ts:518-522`).

**Broken / missing (finding F-03, LOW).** `auctionBidsFromPrice` (`livestock-processing.ts:894`) is consumed only by the advisory quote path (`tools/registry/quotes.ts:533`), while the live sale uses the separate `auctionBidsForState`. Both produce a ladder, but an auditor cannot rely on the named helper to predict the settled bids.

**Fix.** Make `auctionBidsForState` delegate to `auctionBidsFromPrice` (or rename the quote helper to make its advisory role explicit) so one bid schedule authority serves both surfaces.

Grounding: `lat.md/events-markets.md`, `lat.md/livestock.md`, `lat.md/quotes` in `lat.md/tool-catalog.md`.
