# Stage 1 - Orientation: can the agent see active events and the current evening close before a sale?

## What the design says

`lat.md/events-markets.md#Events` says event records persist both ends of their
window in `startTick`/`expiresAtTick`, `marketEventReadout` exposes that window
for market events, and `createMarketSystem` publishes a spike's lifecycle as
stable `PRICE_SPIKE_START`/`PRICE_SPIKE_END` notices. `lat.md/weather.md` shows
the contrast for weather events: they surface through staged watch/warning
notices with an enabling tool, not through a price board.

`lat.md/marketing-channels.md#Advice-led spot decisions` adds that the latest
delivered advice signal stays visible even without a marketing plan.

## The surface that actually exists

| Read | Where | What it returns |
|---|---|---|
| `get_market_prices` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 19) | the whole `MarketState`: `pricesCents`, `basePricesCents`, `spikeMultiplier`, `lastClose`, `closeHistory`, `priceProfiles`, `priceProvenance`, `contracts`, `positions` |
| `get_input_market` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (order 74) | `marketStatus.events` = `marketEventReadout(state)` plus rhythm status |
| `get_events` | `src/farmbench/tools/registry/events.ts#eventsToolEntries` (order 5) | raw event list with `stage` |
| `get_events_summary` | same file (order 5.1) | `summarizeEventBreadth` rows: stage, magnitude, affected systems |
| `get_market_offers` | `observe.ts` (order 71) | market plus per-crop `spotPriceCents`, `forwardPriceCents`, buyers and delivery slots |
| `buildObservation` | `src/farmbench/engine/observe.ts#buildObservation` | `events` (today's starts only), `notices`, `sales.saleableLots` with `enablingTool: 'sell_spot'` |

## What works

- The close and the spike are observable before a sale. `get_market_prices`
  returns the persisted `pricesCents` (spiked), the unshocked
  `basePricesCents`, `spikeMultiplier`, `lastClose` and `closeHistory`; a probe
  during an armed spike read `corn 610, base 462, spike 1.32`.
- The event window is observable. `get_input_market` returned
  `{eventId: 'price_spike', active, startTick, expiresAtTick, startDay,
  endDay, daysRemaining}` from `marketEventReadout` for the armed event.
- `get_events` returns the raw event with `stage`, and `get_events_summary`
  returns stage/magnitude/affected systems.
- Sale opportunities carry an enabling tool: `buildSalesObservationSlices`
  (`src/farmbench/engine/observe-views.ts`) stamps `enablingTool: 'sell_spot'`
  on each saleable lot and the quote is the same `spotQuoteForLot` settlement
  reads.

## What is broken or missing for an AI agent

1. **`get_events` promises views it cannot deliver.** Its description says
   "Use action=summary ... action=chains ... default returns the raw event
   list", and the handler reads `action`/`view`
   (`src/farmbench/tools/registry/events.ts#eventsToolEntries`), but the
   generated read schema prunes `action` because
   `src/farmbench/tools/registry.ts#readToolArgKeys` keeps it only when the
   description matches `/Actions?:/i`. A dispatcher probe returned
   `VALIDATION_ERROR {"tool":"get_events","issues":[{"message":"must NOT have
   additional properties"}]}` for `{action:'summary'}`, `{action:'list'}`,
   `{view:'summary'}` and `{action:'chains'}`. `get_events_summary` covers the
   summary case, but the chains view is unreachable.
2. **No single read joins "active event" and "current close".** The core
   observation's `events` field is built by filtering
   `event.startTick <= clock.ticks && event.yearIndex === clock.yearIndex &&
   event.day === clock.day` (`observe-views.ts#buildObservationTail`), i.e. it
   lists events that *started today* with only `id/eventId/name/phase/severity`.
   An active multi-day event disappears from it after its start day, and no
   window, magnitude or multiplier is carried. The agent must call
   `get_market_prices` and `get_events` separately and join them by hand.
3. **`get_market_prices` silently ignores paging/filter arguments.** The read
   schema keeps `cursor`, `days`, `from_day`, `limit`, `to_day`, `year_index`
   and `zone_id` because they are in
   `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST`, but the handler
   `invoke: (state) => ...` never reads them and returns no `ignoredArgs`. A
   probe with `{limit: 2}` returned all 19 crops with no echo. The same holds
   for `get_events_summary`.
4. **The market read is unbounded by design.** `MarketState.closeHistory` is
   capped at `MARKET_CLOSE_HISTORY_LIMIT` = 3650 records
   (`src/farmbench/engine/markets.ts#recordMarketClose`); `get_market_prices`
   returns the entire object, which grows toward the runner's 512 KiB result
   cap (`src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES`) in multi-year
   runs and then truncates to a 2,000-character preview.

## How to fix

- Add `action` (enum: `list|summary|chains`) to the hand-written/read schema for
  `get_events`, or change the description to `Actions: summary, chains` so
  `readToolArgKeys` keeps it; add a schema-parity probe that invokes every
  documented action.
- Add a `market:` block to `buildObservation` carrying `lastClose`,
  `spikeMultiplier` and the active event rows from `marketEventReadout`, or add
  a compact `get_market_close` read that joins them.
- Drop `READ_ARG_ALLOWLIST` paging keys from tools whose handler does not read
  them, or echo them in `ignoredArgs` (the policy `get_input_market` already
  follows through `ignoredMarketReadArgs`).
- Give `get_market_prices` an explicit projection: latest close plus current
  prices, with `closeHistory` behind a paging argument or a bounded tail.
