# Stage 1 - Orientation

Question: does `buildObservation` surface auction lots, reserve guidance and
hammer estimates before a machine is listed?

## What the design docs intend

- `lat.md/machinery-labor.md#Acquisition and auctions` describes the auction as an
  ownership-change path alongside `buyMachine`/`sellMachine`, with
  `auctionMeetsReserve` and `auctionRealisedGrossCents` deciding the sale and
  `auctionSettlement` settling it.
- `lat.md/events-markets.md` is the doc the prompt names for "how auctions,
  reserves and relist events are published to the agent". It documents market
  price, event and competitor notices (`PRICE_SPIKE_START`/`PRICE_SPIKE_END`,
  event watch/warning) but contains no machinery-auction publication path at all.
- `lat.md/tools.md#Observations` says `buildObservation` projects "alerts,
  deadlines, notices, postings" and a bounded `opportunities` list, and that
  sales slices are bounded by `SALES_SLICE_LIMIT`/`SALES_SLICE_CHAR_BUDGET`.
- `lat.md/tool-catalog.md#Provider schema surface` documents the narrowing rule
  that read-only tools "keep only entity ids named in the description plus
  detail, cursor, offset, limit, date/zone filters, and action when the
  description lists actions".

## Live path traced in the code

1. `src/farmbench/engine/observe.ts#buildObservation` calls
   `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; the result
   is published as `Observation.sales` (`SalesObservation`, whose `auctions`
   field is declared at `src/farmbench/engine/observe.ts` around line 2297).
2. Inside `buildSalesObservationSlices`:
   - machine listings are filtered to `status === 'open'` only
     (`src/farmbench/engine/observe-views.ts`, lines 1492-1495);
   - only then is `auctionHammerWithReserve` called, with
     `bookCents = machineBookValueCents(machine)`, no acquisition date and
     `seed = energyWeatherSeedForState(state)` (lines 1509-1518);
   - the `assetSales.machines` slice publishes up to four machines with
     `quoteCents = realisticResaleValueCents(...)`, `bookCents` and
     `enablingTool: 'sell_machine'` (lines 1889-1899). It never names
     `list_machine_auction` or an auction estimate.
3. `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` prunes slices
   against a 900-character budget in `SALES_SLICE_PRUNE_ORDER`; `SALES_SLICE_LIMIT`
   is 4, so at most four machine lots and four land lots are shown and the
   `auctions` slice can be dropped entirely without a dropped-count.
4. The intended pre-listing estimate is
   `src/farmbench/tools/registry/quotes.ts#getAuctionQuote` (tool
   `get_auction_quote`, order 74.8, phase `*`, read-only). It reads
   `machineId`/`machine_id` and `head`, calls
   `auctionRealisedGrossCents` on `fullConditionValueCents(machine)` and returns
   gross plus `auctionSettlement` with `enablingTool: 'list_machine_auction'`.

## Probe (`--seed 1`, dispatcher)

Opening observation, before any listing:

```json
"openingObservationAuctions": null
```

After `list_machine_auction { machineId: "utility_tractor_75" }`:

```json
{
  "listingId": "MA-utility_tractor_75-0",
  "machineId": "utility_tractor_75",
  "status": "open",
  "reserveCents": 999999999,
  "bookCents": 2769231,
  "grossEstimateCents": 934384,
  "reserveMet": false,
  "enablingTool": "settle_machine_auction"
}
```

After the reserve failure (listing `not_sold`) and again after relisting
(`relisted`), the observation auctions slice is `null` in both cases.

`get_auction_quote` through the dispatcher:

```json
{ "machineId": "utility_tractor_75" }
=> VALIDATION_ERROR  "must NOT have additional properties"

{}
=> OK  { "kind": "livestock", "head": 1, "referenceCentsPerHead": 111840,
         "enablingTool": "cull_livestock" }
```

Its exported provider schema (`exportToolSchemas()`) admits only
`days, fromDay, limit, toDay, yearIndex, zone_id, dry_run` - no `machineId`,
`herdId`, `speciesId` or `head`.

Cause: `src/farmbench/tools/registry.ts#isReadTool` classifies the `get_` name as
a read, and `#readToolArgKeys` keeps an id key only when the tool description
names its base word. The `get_auction_quote` description never says "machine",
"herd" or "species", and `head` is neither an id nor on `READ_ARG_ALLOWLIST`.
The handler therefore has no reachable input through the dispatcher.

## Verdict

**Partial / broken for an AI agent.** Auction lots are observable only after a
listing is open, the hammer estimate is post-listing, and there is no reserve
guidance in observation. The one engine-computed pre-listing quote tool is
schema-dead and, when called empty, answers a livestock question instead.

## What works

- An open machinery listing is surfaced with reserve, book, gross estimate and
  `reserveMet` (`observe-views.ts#buildSalesObservationSlices`).
- `get_machinery_status` publishes per machine `condition`, `engineHours`,
  `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`,
  `estimatedAgeYears` and `resaleValueCents` (`src/farmbench/tools/registry/machinery.ts`),
  so a determined agent can recompute the published hammer formula by hand.

## What is broken or missing

- No working engine quote before the first reserve decision (F49-01).
- No reserve guidance anywhere; observation only reports `reserveMet` after the
  reserve is already fixed (F49-01, F49-10).
- Failed/relisted lots disappear from observation (F49-03).
- `assetSales.machines` steers the agent to the weaker direct-sale outlet
  (F49-10).
- The `auctions` slice is limited to four rows and is prunable by a 900-char
  budget with no truncation notice (F49-16).

## Fixes

1. In `src/farmbench/tools/registry/quotes.ts#getAuctionQuote`, either hand-write
   an `inputSchema` with `machineId`/`herdId`/`speciesId`/`head`, or name those
   ids in the description so `registry.ts#readToolArgKeys` keeps them; add a
   `REQUIRED_TOOL_ARGS` alternative so an empty call is `VALIDATION_ERROR`
   instead of a default livestock quote.
2. In `observe-views.ts#buildSalesObservationSlices`, publish a pre-listing row
   per machine (or at least in `assetSales.machines`) with `auctionGrossCents`,
   `auctionNetCents`, `suggestedReserveCents` and `enablingTool:
   'list_machine_auction'`, using the same `fullConditionValueCents` +
   acquisition-date basis as settlement.
3. Include `not_sold`/`relisted` listings in the `auctions` slice and add a
   dropped-count to `boundSalesSlices`' truncation.
