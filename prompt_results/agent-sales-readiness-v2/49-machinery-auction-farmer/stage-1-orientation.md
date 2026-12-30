# Stage 1 — Orientation

Question: does `buildObservation` surface auction lots, reserve guidance and hammer
estimates before listing?

## Verdict

**Fail.** The auction data exists in `SalesObservation.auctions`, but it is
unreachable through the public observation: the 900-character sales budget prunes
the whole slice. The agent can obtain a pre-listing hammer estimate only by calling
`get_auction_quote` explicitly, and the estimate is not the settlement authority.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` projects `sales` through
  `boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`).
- `src/farmbench/engine/observe-views.ts` (around line 2110) builds
  `auctions.machines` **only from persisted `state.machineAuctions`** — an unlisted
  machine has no row at all. Each row computes `grossEstimateCents` with
  `auctionHammerWithReserve` (uncapped) using `energyWeatherSeedForState(state)`.
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` is `900`;
  `SALES_SLICE_PRUNE_ORDER` lists `auctions` after the floor keys; the floor keys
  (`saleableLots`, `assetSales`, `parkedOrders`, `customHire`, `elevator`) alone
  serialise to ~5,000 characters in the standard opening state. `auctions` is
  therefore always deleted and the dropped count is published as
  `sales.machineListingsDropped` (declared in
  `src/farmbench/engine/observe.ts#SalesObservation`).
- `src/farmbench/tools/registry/quotes.ts#get_auction_quote` is the only pre-listing
  quote surface and delegates to `machineryAuctionQuoteFor`; its `data.enablingTool`
  is `list_machine_auction`.
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status` publishes
  `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`
  and `estimatedAgeYears`, but no auction listing, reserve or hammer field.

## Runtime probe (`--seed 1`)

Before listing (`get_observation`):

- `sales` keys: `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator`.
- `sales.auctions` absent; no auction notices.
- `sales.assetSales.machines` has 4 rows (the `SALES_SLICE_LIMIT` cap), each with
  `enablingTool: 'sell_machine'` — no auction enabling tool.
- `get_auction_quote {machineId:'planter_8row'}` returned:
  `bookCents 1,538,462`, `navMarkCents 750,000`, `grossCents 735,675`,
  `noisePct -0.0191`, `settlement.netCents 698,605`,
  `valuationBasis: 'persisted_nav_resale_plus_bounded_noise'`.

After `list_machine_auction {machineId:'planter_8row', reservePriceCents:900000}`
returned `OK` (listing `MA-planter_8row-0`), `get_observation` still contained **no**
`sales.auctions` key; it returned `sales.machineListingsDropped: 1`. The listing is
invisible to the agent through observation.

## Estimate vs settlement disagreement

`observe-views.ts` builds the annotation estimate with the uncapped
`auctionHammerWithReserve`, while settlement uses `machineryAuctionQuoteFor`, which
caps the hammer at `persisted resaleValueCents × (1 + AUCTION_MARKET_NOISE_PCT)`.
Seed-1 opening fleet comparison:

| machine | persisted resale | cap (×1.1) | observation `grossEstimateCents` | settled `grossCents` |
|---|---:|---:|---:|---:|
| `grain_truck_25t` | 165,000 | 181,500 | 626,538 | **181,500** (`cappedByAuthority: true`) |
| `planter_8row` | 750,000 | 825,000 | 735,675 | 735,675 |

So even if the slice were not pruned, the displayed hammer for `grain_truck_25t`
would overstate what the auction pays by 3.45×.

## What works / what is broken

- **Works:** `get_auction_quote` gives an authoritative, deterministic, read-only
  estimate with the enabling tool and settlement fees; `get_machinery_status` gives
  condition, hours, book and resale.
- **Broken:** `buildObservation` never publishes a machine auction listing, reserve,
  status or hammer estimate in the normal state; the slice's estimate is uncapped and
  differs from the settlement authority.

## Fixes

1. Move `auctions` out of the prunable `SALES_SLICE_PRUNE_ORDER` path (in
   `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`): either put
   `auctions` in `SALES_SLICE_FLOOR`, or publish a compact
   `machineAuctions` summary beside the budgeted `sales` block (listing id, machine
   id, status, reserve, hammer estimate, `enablingTool`). Keep at least one row while
   a live listing exists.
2. Make the observation estimate call
   `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`
   instead of `auctionHammerWithReserve` so the displayed number is the settled
   mark (`cappedByAuthority` included).
3. Add an `auction` block to `src/farmbench/tools/registry/machinery.ts`
   (`get_machinery_status`) with listing state and the estimated hammer so a
   pre-listing plan does not require a hidden slice.

