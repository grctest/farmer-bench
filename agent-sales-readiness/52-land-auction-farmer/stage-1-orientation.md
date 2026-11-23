# Stage 1 — Orientation

Before bidding, the agent needs to see open land auctions, a reserve derived from soil and commodity cycle, and the neighbour bids it will face. The read tool is live and safe in every phase, but the observation builder exposes **no** auction, reserve derivation or neighbour-bid view at all — neighbour standing appears only as a generic community externality. The agent must already know to call `get_land_auctions`, and even that tool returns catalog reserve/rent numbers rather than the soil/cycle reserve or projected bids.

## What works

- `get_land_auctions` is registered and callable in every phase: tool name/action at `src/farmbench/tools/registry/land-auctions.ts:94-97`, registration via `landAuctionsToolEntries` at `src/farmbench/tools/registry.ts:53,179`. It returns catalog lots merged with recorded outcomes, `status`, `daysUntilClose`, renegotiations and last-auction stamps (`land-auctions.ts:101-162`). [[lat.md/tool-catalog#Money and risk]]
- Auction lots are catalog-backed and validated by `loadLandAuctionCatalog` / `parseLandAuctionCatalog` (`src/farmbench/catalog/land-auctions.ts:16-49`), loaded into the catalog bundle at `src/farmbench/catalog/loader.ts:27,201,233`. The two lots open on days 120–135 (sale) and 250–265 (rent) (`src/farmbench/catalog/data/land-auctions/auctions.json:5-27`), so they are reachable inside the 365-day clock. [[lat.md/catalog-domains#Products, markets, and finance]]
- Neighbour identity, distance, bearing and standing *are* published: `buildObservation` maps `state.neighbours` into `externalities.neighbours` at `src/farmbench/engine/observe.ts:924-930` (shape declared at `:740-746`), and `get_community_status` exposes a fuller report (`src/farmbench/tools/registry/community.ts:762`). [[lat.md/events-markets#Supply shocks and competitors]]
- The generic opportunity surface works — `visibleProfitOpportunities` is imported at `src/farmbench/engine/observe.ts:36` and sliced into `opportunities` at `:1972-1979` — it simply contains no auction candidate. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No auction in orientation.** `buildObservation` has zero occurrences of `auction` or `bid` (verified across `src/farmbench/engine/observe.ts`), and `profit-opportunities.ts` offers only a lease-*enrollment* item (`:200`), not a land auction. An agent that relies on `get_observation` never learns that a lot is open, that a reserve exists, or when it closes.
- **No reserve guidance.** `get_land_auctions` returns catalog `reservePriceCents` / `rentCentsPerAcre` (`land-auctions.ts:117-134`) but never calls `leaseAuctionReserveCentsPerAcre`, so the soil/commodity-derived reserve the persona is supposed to derive is invisible before bidding (see stage 3).
- **No neighbour-bid view.** The tool projects lots only (`:137-162`); it does not call `neighbourAuctionBids`. Neighbour bids are computed later inside `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:718-725`), so the agent cannot size a sealed bid against them in advance.
- **Standing is not cleared as bid capacity.** `externalities.neighbours` carries `standing` but not the `kind`-filtered, appetite-weighted bid that clearing actually uses (`lease-engine.ts:656-686`), so the published numbers are not directly usable.

## How to fix

- Add an auction opportunity source to `buildObservation` (`observe.ts:1972-1979`, alert assembly `:1610,2097`) with `tool: 'bid_on_land_auction'`, the lot id, `opensDay`/`closesDay`, reserve and `requires` pointing at `get_land_auctions`.
- Extend `get_land_auctions` (`land-auctions.ts:137-162`) to include `commodityCycleIndex`, the engine-derived reserve from `leaseAuctionReserveCentsPerAcre`, and a `projectedNeighbourBids` array from `neighbourAuctionBids` using the same state neighbours.
- Publish the `kind === 'farm'` filter and appetite factors (or the resulting cents/acre) rather than raw standing so the agent sees the bid it will actually face.

## Evidence

Source-verified: `src/farmbench/tools/registry/land-auctions.ts:94-97,101-162`; `src/farmbench/engine/observe.ts:36,573,740-746,824,924-930,1610,1972-1979,2097`; `src/farmbench/engine/profit-opportunities.ts:200`; `src/farmbench/catalog/land-auctions.ts:16-49`; `src/farmbench/catalog/data/land-auctions/auctions.json:5-27`; `src/farmbench/tools/registry.ts:53,179`. Seed-1 driver probe ran successfully but exercised no auction (see folder README and stage 8).
