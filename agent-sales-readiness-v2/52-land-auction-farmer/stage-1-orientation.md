# Stage 1 — Orientation

Before bidding, the agent needs to learn that an auction window is open, see the reserve that will actually gate clearing, and know what competition to expect. Current source publishes a `sales.auctions` slice, but it is populated only from recorded lots (not catalog lots) and reports the catalog reserve rather than the engine reserve used for rent clearing.

## What works

- `buildObservation` publishes `sales.auctions` via `buildSalesObservationSlices` (`src/farmbench/engine/observe.ts:1179-1249`; `src/farmbench/engine/observe-views.ts:482-542`), including a `land` array with `enablingTool: 'bid_on_land_auction'` (`:538`) and a `machines` array with reserve/book/hammer detail. [[lat.md/tools#Observations]]
- `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts:122-215`) synthesizes catalog lots with `opensDay`/`closesDay`, `daysUntilClose` (`:188-192`), `status` and an `engineReserveCentsPerAcre` derived from soil/cycle (`:172-187`).
- Commodity-cycle index is state-derived from current vs base market prices (`src/farmbench/engine/lease-engine.ts:552-576`), so an agent can recompute the reserve from observed market data. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **F-03:** the observation slice reads only `state.landAuctions?.lots` with `status === 'open'` (`observe-views.ts:486-490`); on a fresh farm the catalog lots have not been recorded yet, so no auction appears. Its `reserveCents` is `lot.reservePriceCents ?? 0` (`:536`) — 28,000/ac for the rent lot — while clearing uses the engine reserve (≈8,900/ac for soil C at cycle 1).
- **F-02:** neighbour bids are not projected in either the observation or the read tool, so the agent cannot size a sealed bid.
- There is no auction entry in `PROFIT_OPPORTUNITIES`, so the 8-item observed-opportunities slice (`src/farmbench/engine/observe.ts:10,1240-1248`) never suggests an auction. [[lat.md/agent-readiness#Sales and valuation prompts]]

## How to fix

1. Synthesize catalog lots into the observation slice and emit the clearing reserve (`engineReserveCentsPerAcre`), days-to-close and the enabling tool.
2. Add projected neighbour bids/top bidder to `get_land_auctions`.
3. Add an `auction_window` opportunity with `requires: ['get_land_auctions']`.

## Evidence

`src/farmbench/engine/observe.ts:10,1179-1249`; `src/farmbench/engine/observe-views.ts:482-542`; `src/farmbench/tools/registry/land-auctions.ts:122-215`; `src/farmbench/engine/lease-engine.ts:552-576`; `src/farmbench/catalog/data/land-auctions/auctions.json`. Probe unavailable (EIO), see F-09.
