# Stage 1 - Orientation before bidding

Question: does `buildObservation` surface land auctions, reserve guidance and neighbour bids before the agent bids?

Status: **broken** - the auction slice exists but is structurally unreachable.

## What the docs say

- `lat.md/tools.md` (Observations): `buildObservation` projects fields, herds, payables, work orders, alerts, deadlines, notices, postings, the previous-day result, a bounded `opportunities` list and bounded sales slices.
- `lat.md/tool-plumbing.md` (Land and manure): `get_land_auctions` merges catalog auction definitions with recorded lots and publishes reserve per acre, a neighbour-bid preview, a window code and `daysUntilClose`.
- `lat.md/land-water.md` (Parcels and ownership / Leases): ownership changes flow through land auctions and acquisition paths; the public `bid_on_land_auction` replaces the internal helper.

## What the code does

The observation's only land-auction surface is `SalesObservation.auctions.land` (`src/farmbench/engine/observe.ts:2297-2318`), projected by `buildSalesObservationSlices`:

- `src/farmbench/engine/observe-views.ts:1496-1500` filters `state.landAuctions?.lots` to `lot.status === 'open'` before slicing.
- The only writer of `landAuctions.lots` is `bid_on_land_auction`, and it writes only `{ ...lotBase, status: 'won' }` (`src/farmbench/tools/registry/land-auctions.ts:541-550` for rent, `636-645` for sale). There is no writer of `status: 'open'` anywhere in `src/` (grep: only the type union at `src/farmbench/engine/state/land-auction-state.ts:22`).
- The deadline wall has the same gate: `namedDeadlines` pushes `auction_close` only for persisted lots with `status === 'open'` (`src/farmbench/engine/observe-alerts.ts:1085-1096`).
- `src/farmbench/engine/financial-lifecycle.ts:328-382` closes persisted `open` lots and emits `LAND_AUCTION_CLOSED`; since no `open` lot is ever persisted, that notice is dead too.
- The catalog auctions (six lots in `src/farmbench/catalog/data/land-auctions/auctions.json`) are never mirrored into state, so they cannot reach either surface.
- `get_profit_levers` / `PROFIT_OPPORTUNITIES` has no land-auction lever (`src/farmbench/engine/profit-opportunities.ts:25+`).

### Probe (seed 1, day 1)

`get_land_auctions` through the dispatcher returns all six lots with their reserve and neighbour preview, but every lot is `windowCode: AUCTION_NOT_OPEN`, `status: closed`, `daysUntilClose: 0`. The observation at the same state contains no land-auction row because `state.landAuctions.lots` is empty.

Two secondary readout defects are visible in the same probe:

- `daysUntilClose` is `0` for a window that has not opened (`src/farmbench/tools/registry/land-auctions.ts:268-270`); an agent can read that as "closing today".
- `catalogLotStatus` maps "not yet open" and "already closed" to the same `'closed'` status (`land-auctions.ts:83-91`); only `windowCode` distinguishes them.

## What works

- The read tool itself is rich once called: kind, acres, parcel soil class/features, opening bid, catalog reserve, engine reserve, neighbour top bid and count, window code.
- Lease notice/renewal deadlines are projected for leases that already exist (`src/farmbench/engine/observe-alerts.ts:783-800`).

## What is broken or missing for an AI agent

- No proactive signal that an auction window exists or is about to open. In a 365-day run with 40 rounds/day the day-120-135 and day-250-265 windows are easy to miss entirely.
- No reserve guidance or neighbour-bid preview in the observation; the agent must already suspect an auction and call the tool.
- The dead `auction_close` deadline and `LAND_AUCTION_CLOSED` notice are unreachable code paths that look live in the docs.

## Fix

1. Make the orientation source the catalog, not the persisted lots: in `namedDeadlines` (`observe-alerts.ts:1085`) iterate the merged catalog+recorded lots (or have `financial-lifecycle` persist an `open` lot record when a window opens) so `auction_close` and the `sales.auctions.land` slice can fire.
2. Publish `bidUnit` (`cents_per_acre` for rent/renewal, `total_cents` for sale) and a `closingDay` on each lot row.
3. Compute `daysUntilClose` as `closesDay - day` even before the window opens (or rename it `daysOpenEndsIn`), and split status into `upcoming|open|closed`.
4. Add a land-auction `ProfitOpportunity` with an explicit relevance case so the bounded observation opportunity list can rotate it in.
