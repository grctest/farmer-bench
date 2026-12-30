# 01 — Orientation

**Question:** does an observation tool expose active events and the current
evening close before any sale?

**Result:** yes, through several surfaces — but the event summary action on
`get_events` is unreachable at the validation boundary, and the observation
alert does not name an enabling sale tool.

## What works

- **Observation carries the full market block.** `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`) attaches
  `market: state.market` (observe.ts:417), which includes `pricesCents`,
  `basePricesCents`, `spikeMultiplier`, `lastClose` and `closeHistory`.
  The observation also maps live events into `alerts` as `event:<id>` and puts
  the day's event into `activity.events`
  (`src/farmbench/engine/observe-views.ts#buildObservationTail`).
  `runtime-probed`: during the armed spike,
  `probes/probe-price-spike-loop.seed1.out` records observation alert
  `event:EV-0-armed-price_spike-3` plus a `PRICE_SPIKE_START` notice.
- **`get_events` lists the event with stage.** `eventsToolEntries` →
  `get_events` (`src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  registered at order 5) reads `state.events` and computes `stage` with
  `eventStage` (`src/farmbench/engine/events-breadth.ts#eventStage`).
  `runtime-probed`: `get_events {}` returned
  `EV-0-armed-price_spike-3` with `stage: "active"`, `startTick: 8`,
  `expiresAtTick: 12`, `affectedSystems: ["markets"]`.
- **`get_input_market` exposes a market-event readout.** `marketsToolEntries` →
  `get_input_market` (`src/farmbench/tools/registry/markets.ts:2530`) returns
  `marketStatus.events` from
  `marketEventReadout` (`src/farmbench/engine/market-system.ts:361`) with
  `active`, start/end day, `daysRemaining`. `runtime-probed`: `active: true`,
  `startDay: 3`, `endDay: 4`, `daysRemaining: 1`.
- **`get_market_prices` exposes the close and the multiplier.** `observeToolEntries`
  → `get_market_prices` (`src/farmbench/tools/registry/observe.ts:961`) returns
  `state.market` verbatim. `runtime-probed`: `spikeMultiplier: 1.32`,
  `basePricesCents.corn: 458`, `pricesCents.corn: 605`, `lastClose: {day: 2}`.
- **`get_spot_quote` publishes the pre-sale quote with an enabling tool.**
  `quotesToolEntries` → `get_spot_quote`
  (`src/farmbench/tools/registry/quotes.ts:110`) returns
  `priceCentsPerUnit`, `marketPriceCentsPerUnit`, `gradeAdjustedMarketPriceCents`,
  `grade`, `source` and `enablingTool: "sell_spot"`. `runtime-probed`:
  book-1000 lot quoted `605 / 605 / 605`, book-500 lot quoted `500 / 605 / 605`.
- **`get_events_summary` publishes magnitude and stage.** It returns
  `summarizeEventBreadth` rows (`src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`).

## What is broken or missing for an AI agent

1. **`get_events` rejects its own documented `action` modes.**
   The tool description says "Use action=summary … action=chains …", but the
   generated read-tool schema drops `action` because
   `readToolArgKeys` (`src/farmbench/tools/registry.ts:365`) only keeps
   `action` when the description matches `/Actions?:/i`. `runtime-probed`:
   `invokeTool(session, 'get_events', { action: 'summary' })` returned
   `code: "VALIDATION_ERROR"` with
   `message: "must NOT have additional properties"` (see
   `probes/probe-price-spike-loop.seed1.out`, `eventsSummary`).
   The working substitute is `get_events_summary`, which takes no arguments.
2. **Inconsistent default shape.** `get_events` default returns a bare JSON
   array (`[...]`), while `get_events_summary` returns `{ events, count }`.
   An agent reading the default response must branch on array vs object.
3. **The observation alert has no enabling tool.** The event alert is
   `event:EV-0-armed-price_spike-3` with no `enablingTool`, even though the
   action is `sell_spot`/`get_spot_quote`. The market block also has no
   `activeMarketEvent` flag; the agent must infer the spike from
   `spikeMultiplier > 1` or join against `get_events`.
4. **`get_market_prices` has no close-age or event flag.**
   It exposes `lastClose` but not whether the current `pricesCents` is an
   event-adjusted quote or a stale close after expiry (see
   [04-close-update.md](04-close-update.md)).

## Fix

- Give `get_events` an explicit `inputSchema` with
  `action: { enum: ['list', 'summary', 'chains'] }` and `view`, or change its
  description to start with `Actions: summary, chains` so
  `readToolArgKeys` keeps `action`
  (`src/farmbench/tools/registry/events.ts#eventsToolEntries`).
- Return `{ events, count }` from the default `get_events` path for parity with
  `get_events_summary`.
- Add a `marketEvents` slice to `buildObservation` (or reuse
  `marketEventReadout`) with `active`, `expiresAtTick` and an `enablingTool` of
  `get_spot_quote` / `sell_spot`. Give the `event:` alert an enabling tool.
- Add `eventAdjusted: boolean` to the market block or `get_market_prices` so an
  agent can distinguish a spike close from an unshocked close.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Events`,
  `lat.md/marketing-channels.md`, `lat.md/weather.md`.
- `source-verified`: `observe.ts#buildObservation`,
  `observe-views.ts#buildObservationTail`, `events.ts#createEventSystem`,
  `market-system.ts#marketEventReadout`, `tools/registry/events.ts#eventsToolEntries`,
  `tools/registry/markets.ts#marketsToolEntries`, `tools/registry/observe.ts`,
  `tools/registry/quotes.ts`.
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`.
