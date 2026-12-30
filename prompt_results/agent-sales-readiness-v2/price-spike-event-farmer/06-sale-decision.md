# 06 — Sale decision

**Question:** can the agent observe the spike and sell at the engine-derived
bumped close?

**Result:** yes — within the evening sale window — and the receipt shows the
engine-derived price. The mismatch between the one-day event and the
evening-only `sell_spot` window is a real timing problem for events that roll
at the evening phase.

## What works

- The agent can read the spike first (`get_events`, `get_input_market`,
  `get_observation`) and fetch the engine quote with `get_spot_quote`,
  which names `enablingTool: "sell_spot"` (`quotes.ts:110`).
- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`)
  derives the price from `marketPrice(state.market, marketCropId)` and
  `spotQuoteForLot`, reports `priceCentsPerUnit`,
  `effectivePriceCentsPerUnit`, `grossRevenueCents`, `frictionCents`,
  `netRevenueCents`, and posts the sale.
- `runtime-probed` (armed day-3 spike, day-3 evening sale of 100 bu):
  - `sell_spot` returned `OK`, `priceCentsPerUnit: 605`,
    `effectivePriceCentsPerUnit: 605`, `grossRevenueCents: 60500`,
    `frictionCents: 151`, `netRevenueCents: 60349`;
  - cash rose by 60,349 cents (`probes/probe-price-spike-loop.seed1.out`);
  - for a book-500 lot the receipt shows `effectivePriceCentsPerUnit: 500`
    and `marketPriceCentsPerUnit` 605 — the quoted engine price is visible,
    but capped (see [05-market-wiring.md](05-market-wiring.md)).
- `sell_spot` is allowed in the evening phase (`phase: 'E'` in the tool
  definition) and rejects out-of-phase calls with `PHASE_NOT_ALLOWED`, which is
  consistent with the documented settlement window.

## What is broken or missing for an AI agent

1. **1-day event vs evening-only sale window.**
   `price_spike` has `duration_ticks: 4` (one day). The interactive sale window
   begins at the evening phase (after the afternoon tick). If the event rolls
   at the evening tick (e.g. seed 16, day 100 evening in
   `probes/probe-event-roll.seed1.out`), the next time the agent can call
   `sell_spot` the clock is already at or past `expiresAtTick`. The only reason
   that sale still pays the bumped price today is the stale-close bug in
   [04-close-update.md](04-close-update.md). If the event rolls at
   morning/afternoon/night, the evening window overlaps the window. This makes
   the "event-timing" edge depend on a phase draw.
2. **`sell_spot` input schema is the domain-wide migration schema.**
   `TOOL_REGISTRY` gives generated mutation tools
   `validationSchemaFor(domain, true)` (`tools/registry.ts:920`), so
   `sell_spot`'s provider schema carries hundreds of unrelated keys (including
   `priceCents`) from the markets domain. The relevant handler keys are only
   `crop`/`crop_id`, `lotId`/`lot_id`, `quantity`/`qty`, `signalRef`,
   `scheduleHaul`, etc. The huge schema has already been used to route
   caller-price aliases into the handler's rejection path, but it is a poor
   tool contract.
3. **The engine quote vs market quote is ambiguous in the receipt for capped
   lots.** The receipt reports `priceCentsPerUnit: 606` (market × standing) and
   `effectivePriceCentsPerUnit: 500` without a `basis` or `bookCapped` flag.
   An agent must cross-read two fields to know what actually paid.

## Fix

- Give `price_spike` enough duration to cover at least one full evening sale
  window on every roll phase (e.g. 8 ticks / two days), or start the event at
  the morning of the next day, or allow `sell_spot` in the afternoon phase.
  Add a regression test for an evening-phase roll.
- Add a per-tool `inputSchema` for `sell_spot` (and other generated mutation
  tools) instead of the domain-wide migration schema, or keep the union for
  dispatch but narrow the provider schema.
- Publish `basis: 'engine-quote' | 'lot-book-cap'` and `bookCapped: true|false`
  in the `SpotLotQuote` and `sell_spot` receipt.

## Evidence

- `doc-verified`: `lat.md/marketing-channels.md#Advice-led spot decisions`,
  `lat.md/events-markets.md#Markets and prices`,
  `lat.md/simulation.md#Phase clock`.
- `source-verified`: `markets-tool-sell-spot.ts#sellSpotToolEntries`,
  `quotes.ts#get_spot_quote`, `markets.ts#sellSpotLot`,
  `markets.ts#marketPrice`, `tools/registry.ts` (validation schema selection).
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-price-spike-armed.seed1.out` (afternoon `PHASE_NOT_ALLOWED`),
  `probes/probe-price-spike-expiry.seed1.out`.
- `derived`: phase overlap from `probes/probe-event-roll.seed1.out` draws.
