# Stage 6 — Caller price

The brief demands that caller-supplied prices be rejected in favour of engine quotes. In this tool, the auction price is by design the agent's sealed bid, so the engine "quote" is the reserve, not the price. The handler does reject three price-like aliases and derives land basis from the catalog, but it has no quote-id rejection path and the per-acre alias is mishandled on sale lots.

## What works

- `ignoredArgs` collects `priceCents`, `purchasePriceCents` and `salePriceCents` from the caller and reports them in success and rejection data (`src/farmbench/tools/registry/land-auctions.ts:300-304,318,342,400,468,557`) — those keys cannot mint a price. [[lat.md/tool-domains#Argument normalization]]
- `marketValueCents` for a sale win is catalog-derived (`parcelSaleQuoteCents` of purchase price × acres) with a reserve/opening-bid fallback (`land-auctions.ts:487-495`), so a caller bid no longer inflates NAV directly.
- `closingCostsCents` is computed by the engine helper (`:475`), not accepted from the caller.
- The agent bid is checked against the engine reserve before any settlement (`:329-345`), so an underbid is explicitly rejected.

## What is broken or missing for an AI agent

- **F-05:** `bidCents` is authoritative and paid; a caller can overpay without limit. There is no `engineQuoteCents`/quote-id to accept or reject, and the first-price policy is undocumented at the tool boundary.
- **F-08:** `bidCentsPerAcre` shares the `bidCents` variable (`:305-313`), so on a sale lot (total reserve 6,300,000c) even a generous per-acre bid fails below reserve.
- The generic schema exposes many non-auction aliases, so a typo like `price` falls through to the default reserve bid silently rather than being flagged.

## How to fix

1. Document first-price explicitly and publish an `engineQuoteCentsPerAcre` id; reject raw `priceCents`-style fields with a dedicated code rather than silently ignoring them.
2. Normalize per-acre bids to totals for sale lots and add a required-argument alternative for a bid key.
3. Keep `marketValueCents` catalog-derived and add a fixed-seed spoofed-price test asserting no NAV mint.

## Evidence

`src/farmbench/tools/registry/land-auctions.ts:283-313,329-345,418,474,487-495,556-558`; `src/farmbench/engine/parcel-transfers.ts:80-96`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.bid_on_land_auction`). [[lat.md/events-markets#Markets and prices]] Probe unavailable (EIO), see F-09.
