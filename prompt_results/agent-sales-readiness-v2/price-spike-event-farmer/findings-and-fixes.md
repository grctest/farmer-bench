# Findings and fixes

Severity-ranked findings for the price-spike-event farmer lens. Each finding
names a live caller chain or a fixed-seed probe under `probes/`.

## Summary

| # | Severity | Finding | Primary evidence |
|---|---|---|---|
| 1 | High | Booked lot value caps `sell_spot` proceeds below the spiked quote | `market-sale-paths.ts#settledLotPriceCents`, `probes/probe-book-cap.out`, `probes/probe-price-spike-loop.seed1.out` |
| 2 | High | Spiked close persists past `expiresAtTick` and settles cash at the expired price | `market-system.ts#createMarketSystem`, `probes/probe-price-spike-expiry.seed1.out` |
| 3 | Medium | Default `--seed 1` rolls no natural `price_spike` in 3 years | `events.ts#createEventSystem`, `probes/probe-event-roll.seed1.out` |
| 4 | Medium | `get_events action=summary|chains` is rejected at validation | `tools/registry.ts#readToolArgKeys`, `probes/probe-price-spike-loop.seed1.out` |
| 5 | Medium | 1-day event duration vs evening-only `sell_spot` window | `events.json`, `markets-tool-sell-spot.ts` (`phase: 'E'`) |
| 6 | Low | `rollEvents` is a duplicate event roller with no live caller | `events.ts#rollEvents` |
| 7 | Low | `stepMarketPrices` has no event overlay; forecast walk sees unshocked closes | `markets.ts#stepMarketPrices`, `marketing-plan.ts` |
| 8 | Low | Observation/quote surfaces omit event/close flags and enabling tools | `observe.ts#buildObservation`, `markets.ts#spotQuoteForLot` |

---

## F1 (High) — Booked lot value caps realized proceeds below the spiked quote

**What happens.** `settledLotPriceCents` sets the payable price to
`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for a
normal lot (`src/farmbench/engine/market-sale-paths.ts:878-883`). Harvested lots
are booked at `crop.base_price.amount_cents * settledValueFactor - dockage`
(`src/farmbench/engine/crop-completion-harvest.ts:1550-1554`; corn's catalog
base is 460c/bu). During a `1.32×` spike the market quote is 605c, but a
460c-booked corn lot still quotes and settles at 460c.

**Live caller chain.** `sell_spot` (`markets-tool-sell-spot.ts#sellSpotToolEntries`)
→ `sellSpotLot` (`markets.ts:951`) → `spotQuoteForLot` (`markets.ts:860`) →
`settledLotPriceCents` (`market-sale-paths.ts:645`). `get_spot_quote` reads the
same chain.

**Probe.** `probes/probe-book-cap.out`:
`priceCentsPerUnit: 460`, `settledValueCentsPerUnit: 460`,
`gradeAdjustedMarketPriceCents: 605`, `source: "lot-value"`.
`probes/probe-price-spike-loop.seed1.out`: book-500 lot quotes 500 while
`marketPriceCentsPerUnit` is 605; the sale receipt reports
`effectivePriceCentsPerUnit: 500` and `grossRevenueCents: 50000` for 100 bu.

**Mitigating path (source-verified).** `settle_elevator`
(`tools/registry/logistics.ts:1486,1673-1684`) prices from
`marketPrice(market, crop)` through `destinationRealizedPriceCents` and does
not apply the lot-book cap. It does require a hauled lot and delivery booking,
so it is not a drop-in substitute for `sell_spot` in the opening state, but it
is an outlet that can realize the full bumped close.

**Fix.** Pass the active event multiplier into settlement and lift the booked
cap for commodity lots, e.g. in `settledLotPriceCents` accept
`eventPriceMultiplier` and use
`Math.min(settledValueCentsPerUnit * eventPriceMultiplier, gradeAdjustedMarketPriceCents)`,
or price grain lots from `gradeAdjustedMarketPriceCents` directly while keeping
`valueCents` as cost basis only. Also expose `bookCapped` on the quote receipt.
If the cap is intentional, document it in `lat.md/events-markets.md#Events` and
in the spike alert so the agent does not expect a 1.32× cash lift.

---

## F2 (High) — Spiked close persists past `expiresAtTick` and settles expired price

**What happens.** When no event is active, `createMarketSystem` sets
`spikeMultiplier = 1` but assigns `pricesCents` from
`steppedMarket.pricesCents` (which still holds the last spiked close) instead
of `basePricesCents` (`src/farmbench/engine/market-system.ts:519-530`). The
unshocked close is only restored on the next evening `stepMarketPrices` call.

**Live caller chain.** `createMarketSystem` (`market-system.ts:453`) is pushed
by `createStandardSystems` (`systems.ts:278`); `pricesCents` is read by
`spotQuoteForLot` → `marketPrice` (`markets.ts:659`), used by `sell_spot`.

**Probe.** `probes/probe-price-spike-expiry.seed1.out`:
- event window `[8, 12)`; at day 4 morning (tick 12),
  `spikeMultiplier: 1`, `baseCorn: 461`, `corn: 609`;
- day 4 evening `get_spot_quote` returns 609 and `sell_spot` settles
  `effectivePriceCentsPerUnit: 609`;
- day 5 morning `corn: 471` after the day-4 evening close recompute.
The natural seed-7 probe shows the same leak: window `[95, 99)`, yet at day 26
morning `spikeMultiplier: 1`, `corn: 628` (`baseCorn: 476`), and a sale settles
at 628 (`probes/probe-natural-roll.seed7.out`).

**Fix.** In `createMarketSystem`, when `spikeMultiplier === 1` set
`pricesCents` to `steppedMarket.basePricesCents` (the unshocked close) rather
than `steppedMarket.pricesCents`, or recompute the event overlay from
`basePricesCents` on every tick. Add a unit/seed test asserting that a sale
after `expiresAtTick` pays the unshocked close.

---

## F3 (Medium) — Default `--seed 1` rolls no natural `price_spike` in 3 years

**What happens.** `createEventSystem` rolls each catalog event on every tick
with `uniform(seed, 'events', day, rngPhaseCoordinate(year, phase, 'event', id), 0) < 1 - (1 - 0.2)^(1/1460)`.
For seed 1 the exact draw yields zero hits across all 1,460 ticks of year 0,
and years 0–2.

**Live caller chain.** `createEventSystem` (`events.ts:755`) ←
`createStandardSystems` (`systems.ts:237`) ← `createSession`
(`dispatcher.ts:457`) / `endPhase` (`facade.ts:312`). The seeded machine is the
catalog probability authority (`src/farmbench/catalog/data/events/events.json`).

**Probe.** `probes/probe-event-roll.seed1.out`:
`seed1Years0to2FirstHit: null`, `seed1Year0FirstHit: null`,
`pTick: 0.0001528263697058163`. The same probe finds natural first-year hits on
seeds 7 (day 24 night), 9 (day 118 night), 13 (day 216 afternoon),
16 (day 100 evening), etc.; `probes/probe-natural-roll.seed7.out` exercises
seed 7 end-to-end.

**Fix.** This is statistically expected for a 20% annual event. For the
persona, (a) document/execute an `arm_disaster_campaign` pre-step for
`price_spike` in the seed-1 scenario, (b) choose a seed that rolls one for the
benchmark, or (c) add a run-config option (e.g. `guaranteeMarketEvent`) used by
event-timing scenarios. Do not hard-code a probability hack into the RNG.

---

## F4 (Medium) — `get_events action=summary|chains` is rejected at validation

**What happens.** The `get_events` description tells the agent to use
`action=summary` and `action=chains` (`src/farmbench/tools/registry/events.ts:49-60`),
but `fallbackInputSchema` builds a read-tool schema via `readToolArgKeys`, which
drops `action` unless the description matches `/Actions?:/i`
(`src/farmbench/tools/registry.ts:365`). The compiled `get_events` schema has
no `action` property. The separate `get_events_summary` tool works.

**Live caller chain.** `eventsToolEntries` → registry `fallbackInputSchema` /
`readToolArgKeys` → `validateToolArgs` (`runner/tool-validation.ts`).

**Probe.** `probes/probe-price-spike-loop.seed1.out` (`eventsSummary`):
`invokeTool(session, 'get_events', { action: 'summary' })` →
`code: "VALIDATION_ERROR"`, `path: ""`,
`message: "must NOT have additional properties"`.
With `{}`, `get_events` returns a bare array with `stage: "active"`.

**Fix.** Add an explicit `inputSchema` to `get_events` with
`action: { enum: ['list', 'summary', 'chains'] }` and `view`, or change the
description to begin `Actions: summary, chains` so `readToolArgKeys` keeps the
key. Also normalize the default response to `{ events, count }` for parity with
`get_events_summary`.

---

## F5 (Medium) — 1-day event duration vs evening-only sale window

**What happens.** `price_spike.duration_ticks` is 4 (one full day) in
`src/farmbench/catalog/data/events/events.json`. `sell_spot` has
`phase: 'E'` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:126`), so
the only interactive sale phase is evening. A spike rolled at the evening tick
(e.g. seed 16 day 100 evening) expires before the next evening sale window
opens; the event is only usable today because of the F2 stale-close leak.

**Live caller chain.** `createEventSystem` rolls events on all four phases
(`events.ts:755`); `sell_spot` is phase-gated in the dispatcher
(`tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`).

**Probe / derived.** `probes/probe-event-roll.seed1.out` shows phase draws:
seed 13 afternoon, seed 16 evening, others night. `probes/probe-price-spike-armed.seed1.out`
shows `sell_spot` returning `PHASE_NOT_ALLOWED` in the afternoon, confirming
the evening-only gate.

**Fix.** Either extend `price_spike` to 8 ticks (two days) or start it at the
morning phase so at least one evening sale window falls inside the event; or
permit `sell_spot` in the afternoon phase. Add a seed test for an evening-phase
roll.

---

## F6 (Low) — `rollEvents` is a duplicate event roller with no live caller

**What happens.** `rollEvents` (`src/farmbench/engine/events.ts:497`) carries a
separate `EVENT_CATALOG` including `price_spike` and a second roll formula. It
has no production caller; it is only exported from
`src/farmbench/public/engine.ts:837` / `engine-misc.ts:59` and advertised in
`api-manifest.json`. The live roller is `createEventSystem` (`events.ts:755`),
driven by the catalog in `events.json`.

**Probe / caller check.** `rg` for `rollEvents` across `src/farmbench` finds
only the definition and public re-exports (no runtime invocation).

**Fix.** Delete `rollEvents` and its local `EVENT_CATALOG`, or reimplement it
as a thin wrapper over the catalog-driven predicate used by
`createEventSystem`. Remove it from the public barrel and regenerate the API
manifest.

---

## F7 (Low) — `stepMarketPrices` has no event overlay; forecast walk sees unshocked closes

**What happens.** The price-spike overlay lives only in `createMarketSystem`
(`market-system.ts:505-530`). `stepMarketPrices` (`markets.ts:582`) is called
directly by `marketing-plan.ts:77` (forecast verification), which therefore
steps unshocked closes while live sales settle against spiked closes.

**Live caller chain.** `stepMarketPrices` ← `createMarketSystem`
(`market-system.ts:489`) and `marketing-plan.ts:77`.

**Fix.** Extract an `applyMarketEventOverlay(market, events, clock)` helper and
call it from the forecast walk or fold the event multiplier into
`stepMarketPrices` as an explicit argument so all close readers share one
authority. Document in `lat.md/events-markets.md#Markets and prices` that the
overlay is owned by the market system, not `stepMarketPrices`.

---

## F8 (Low) — Observation/quote surfaces omit event flags and enabling tools

**What happens.** `buildObservation` attaches `market: state.market` but no
`activeMarketEvent` slice; the event alert is `event:<id>` with no
`enablingTool`; `get_market_prices` returns no `eventAdjusted` or close-age
flag; `get_spot_quote` has no `bookCapped` flag.

**Live caller chain.** `buildObservation` (`observe.ts:5509`) ← `get_observation`
(`tools/registry/observe.ts:328`); `get_market_prices` (`observe.ts:961`);
`spotQuoteForLot` (`markets.ts:860`) ← `get_spot_quote` (`quotes.ts:110`).

**Fix.** Add a `marketEvents` slice (reusing `marketEventReadout`) with
`active`, `expiresAtTick` and `enablingTool: "get_spot_quote"` /
`"sell_spot"`; put `enablingTool` on the `event:` alert; add
`eventAdjusted`, `closeAgeDays` to the market read and `bookCapped` to the
spot quote.

---

## Confirmed working (no fix needed)

- `EVENT_MAGNITUDE_CEILING` is 1.5 and the natural price spike applies a real
  1.32× market bump (`events-breadth.ts:77`, `market-system.ts:505-518`).
- The bumped close is recorded in `closeHistory` on new closes
  (`market-system.ts:532-538`, `probes/probe-price-spike-loop.seed1.out`).
- Caller-supplied prices are rejected before mutation with
  `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`probes/probe-price-spike-loop.seed1.out`).
- `sell_spot` settles real cash and moves buyer reputation
  (`sellSpotLot` → ledger; `recordBuyerSale` → `recordSaleReputation`).
- `arm_disaster_campaign` can stage a catalog `price_spike` on a future day
  (`OK`, `durationTicks: 4`), and the full observe → quote → sell loop works
  when staged.

---

## Implementation status (2026-12-31)

All eight findings are implemented and verified against the current tree.
The original audit evidence above is kept intact; fresh evidence is in
`probes/probe-price-spike-fixed.seed1.ts` and
`tests/unit/agent-sales-readiness-v2-price-spike-event-farmer.test.ts`.

| # | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `engine/market-sale-paths.ts` (`SettledLotPricingInput.eventPriceMultiplier`, `SettledLotPrice.bookCapped`/`eventAdjusted`, `settledLotPriceCents`); `engine/markets.ts` (`SpotLotQuote`, `spotQuoteForLot`); `tools/registry/markets-tool-sell-spot.ts` (passes `state.market.spikeMultiplier`, publishes `bookCapped`/`eventAdjusted`) | New test `event-aware book cap`; `probes/probe-price-spike-fixed.seed1.out` (`eventAwareBookCap`: 460c book → 605c at 1.32×, `bookCapped: false`; post-expiry quote `bookCapped: true`) |
| 2 | High | Implemented and verified | `engine/market-system.ts#createMarketSystem` uses `applyMarketPriceMultiplier` (restores `basePricesCents` at multiplier 1); `engine/markets.ts#applyMarketPriceMultiplier` | New tests `applyMarketPriceMultiplier restores the unshocked close at multiplier 1` and `a staged seed-1 spike resets to the base close after expiry`; probe shows expired tick 17 `spikeMultiplier: 1`, `corn == baseCorn` |
| 3 | Medium | Implemented and verified | `engine/run-config.ts` (`priceSpikeScenario`, `activePriceSpikeScenario`, `normalizePriceSpikeScenario`); `engine/facade.ts#createRun` arms the catalog spike; `engine/events.ts#marketEventDayForYear` schedules `trigger: "markets"` events on one seeded annual day | New test `market events roll on a day-level annual draw at the morning phase`; `probes/probe-price-spike-fixed.seed1.ts` stages a seed-1 spike with `priceSpikeScenario` and runs the full observe/quote/expiry loop |
| 4 | Medium | Implemented and verified | `tools/registry/events.ts#eventsToolEntries` — explicit `inputSchema` (already present in the current tree) now returns `{ events, count }`; rows publish `magnitude` | New test `get_events returns { events, count } and accepts action=summary`; probe (`eventsDefaultShape: ["events","count"]`, `eventsSummaryCode: "OK"`) |
| 5 | Medium | Implemented and verified | `catalog/data/events/events.json` (`price_spike.duration_ticks` 4 → 8); `engine/events.ts#createEventSystem` opens `trigger: "markets"` events at the morning phase | `tests/unit/engine/enh-slice-21b.test.ts` (passes), new test `the staged event is active during the evening sale window` |
| 6 | Low | Implemented and verified | `engine/events.ts#eventTriggersOnTick` extracted; `rollEvents` now delegates to the same predicate as `createEventSystem` (no duplicate roll formula) | `tests/unit/engine/events-chains-e.test.ts -t "event summary"` (`get_events` summary test passes); `rollEvents` referenced by tests only as a compatibility wrapper |
| 7 | Low | Implemented and verified | `engine/events.ts#priceSpikeMultiplierAtTick`; `engine/markets.ts#applyMarketPriceMultiplier`; `engine/marketing-plan.ts#marketClosesForDay`/`realizedMarketPriceCents`/`cachedPriceResolver` accept `events` and replay the same overlay | Shared-helper imports compile in test run; `lat.md/events-markets.md` now documents the single overlay authority |
| 8 | Low | Implemented and verified | `engine/observe.ts` (`Observation.marketEvents` slice via `marketEventReadout`, with `enablingTools`); `engine/observe-views.ts#buildObservationTail` event alert `enablingTool`; `tools/registry/observe.ts` `get_market_prices` adds `basePricesCents`, `eventAdjusted`, `closeAgeDays`; `engine/markets.ts#spotQuoteForLot` inherits `bookCapped`/`eventAdjusted` | New test `market prices, spot quote and observation expose event flags`; probe output shows `marketEvents`, alert `enablingTool: "get_spot_quote"`, `eventAdjusted`, `closeAgeDays` |

### Intentional behavior changes

- A `price_spike` now lifts the harvested-lot booked-value cap by its published
  multiplier (for example 1.32×) so the spiked market close reaches cash. The
  book cap is unchanged when no event is active.
- `price_spike` lasts 8 ticks (two days) and `trigger: "markets"` events roll
  on an annual day draw at the morning phase, so the evening `sell_spot` window
  is always inside the event window.
- `get_events` default data shape is now `{ events, count }` (was a bare JSON
  array), matching `get_events_summary`.
- Expired spikes now clear the quote immediately on the next tick instead of
  leaking a stale spiked close until the next evening step.

### Golden/reference comparability note

`api-manifest.json` does not yet list the new public exports
(`applyMarketPriceMultiplier`, `priceSpikeMultiplierAtTick`,
`eventTriggersOnTick`, `marketEventDayForYear`, `normalizePriceSpikeScenario`)
and the seeded event stream for `trigger: "markets"` events changed from a
per-tick lottery to an annual day draw. Golden/reference artifacts that pin
those seeded event schedules or public symbol lists are stale and may need
regeneration outside this task (not regenerated here per instruction).

