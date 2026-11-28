# Stage 2 — Auction tools

Both the read and the bid/settle actions are exposed; the stale "only `get_land_auctions` exists" finding is fixed.

**Verified `[SV][RP]`.** `landAuctionsToolEntries` (`tools/registry/land-auctions.ts:117-768`) registers `get_land_auctions` (order 106, phase `*`) and `bid_on_land_auction` (order 107, M/A/E); the group is spread into `TOOL_REGISTRY` at `tools/registry.ts:59,198`. The bid handler validates auction id, window (`auctionWindowCode`, `:262-277`), parcel ownership, reserve, cash and listing state, and settles in the same call. Seed-1 probe at day 250: a winning bid returned `code:'OK'`, `bidSource:'first_price_sealed_bid'`, reserve 8,413c, clearing 1,000,000c.

**Fix.** None for reachability; add the neighbour-bid read from stage 1.
