# Stage 1 — Orientation

## Scope

Does `buildObservation` surface land auctions, reserve guidance and neighbour
bids before bidding?

## Source chain

- `buildObservation` (`src/farmbench/engine/observe.ts`) attaches it `sales`
  block from `observe-views.ts` (`salesView`).
- `salesView` builds the land-auction slice at `observe-views.ts` lines
  ~2119–2300 from `state.landAuctions?.lots` only
  (`const allLandLots = (state.landAuctions?.lots ?? []).filter((lot) => lot.status === 'open')`).
- When that slice exists it publishes `reserveCents`, `reserveCentsPerAcre`,
  `engineReserveCentsPerAcre`, `topNeighbourId`,
  `topNeighbourBidCentsPerAcre`, `neighbourBidCount`, `winAtCentsPerAcre` and
  `enablingTool: 'bid_on_land_auction'` — i.e. the correct guidance shape.
- `state.landAuctions` is never initialised in the opening state: it is written
  only by `bid_on_land_auction`, `request_rent_renegotiation` /
  `decide_rent_renegotiation`, and the night sweep in
  `financial-lifecycle.ts` (`closeExpiredLandAuctions`).
- `observe-alerts.ts` (lines ~1316–1324) also walks only
  `state.landAuctions?.lots` for `auction_close` deadlines.
- `opportunities` (`observe.ts` / `profit-opportunities.ts`) contains no
  land-auction lever; the opening 8-entry slice has no `auction` tool at all.

## Runtime evidence (seed 1)

Probe: `probes/probe-land-auction.seed1.ts`.

| Check | Result |
|---|---|
| `state.landAuctions` present at opening | `false` |
| `get_observation.sales` keys | `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` — **no `auctions`** |
| `sales.auctions.land` | `null` |
| opportunity entries naming an auction tool | `[]` |
| `sales.assetSales.parcels` | `[]` (opening farm owns no parcel) |
| `auction_close` deadline | absent (same state-only source) |

After a win, `sales.auctions.land` is still `null` because the slice filters
`lot.status === 'open'` and the persisted lot is `won`; `sales.assetSales`
gains the parcel row (`enablingTool: "sell_land"`).

## What works

- `get_land_auctions` is reachable and returns the reserve, soil class, window,
  top neighbour id/bid and bid count, so an agent that knows the tool has all
  the guidance it needs (`stage-2`).
- The observation projection that exists is complete and consistent with the
  tool: it computes `engineReserveCentsPerAcre`, `neighbourAuctionBids` and
  `winAtCentsPerAcre` the same way.

## What is broken or missing for an AI agent

- **High — the opening observation is auction-blind.** An agent that reads only
  `get_observation` cannot discover that a land auction exists, when it opens,
  what the reserve is, or what the neighbours will bid. The slice and the
  deadline both depend on persisted `state.landAuctions.lots`, which do not
  exist until the agent has already bid.
- **Medium — `get_land_auctions` publishes no win price.** The tool exposes
  `topNeighbourBidCentsPerAcre` but not the `winAtCentsPerAcre` that
  `observe-views.ts` computes, so the "how much do I need to bid" answer must be
  derived by the caller.
- **Medium — the observation slice is capped at 4 (`SALES_SLICE_LIMIT`) behind a
  state-only source**, so even after fixing the source the six catalog lots
  would be truncated unless the cap is applied after the catalog union.

## How to fix

- In `salesView` (`src/farmbench/engine/observe-views.ts`), project the catalog
  `landAuctions.auctions` into the same lot shape when
  `state.landAuctions?.lots` is missing or lacks an id, mirroring
  `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts`).
- In `observe-alerts.ts`, generate `auction_close` deadlines from the catalog
  lots as well as persisted lots.
- Add a land-auction opportunity lever (or an `enablingTool` on the ready row)
  pointing at `bid_on_land_auction`, with `requires` naming cash and the open
  window.
- Publish `winAtCentsPerAcre` from `get_land_auctions` so the read tool and the
  observation agree.

