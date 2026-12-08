# Verification — price-spike-event farmer

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

- `events.json:31-39` `price_spike` (annual_probability 0.2, duration 1, low).
- `events.ts:747-1271` `createEventSystem` (rolls catalog events, appends state).
- `events.ts:361-382` `armCatalogEvent` (morning start, catalog duration).
- `events.ts:447-456` `eventSeverityMagnitude` (low 0.4).
- `events-breadth.ts:28`, `56-77` spike band and 1.5 ceiling.
- `market-system.ts:332-412` spike detection, multiplier, overlay, notice.
- `market-system.ts:341-347` `stepMarketPrices` caller; `markets.ts:498-572` no event awareness.
- `markets.ts:942-1003` anti-mint cap + balanced settlement.
- `markets-tool-sell-spot.ts:129` `sell_spot` phase `E`.
- `systems.ts:169`, `207` event and market systems registered.

## What could not be verified

- Whether seed 42 naturally rolls a `price_spike` in a 365-day run (no runtime probe).
- Actual multiplier and realized cash for a captured spike (no runtime probe).

## Queries used

- `rg "createEventSystem|rollEvents|price_spike|EVENT_MAGNITUDE_CEILING" src`
- `rg "arm_disaster_campaign|armCatalogEvent|armSeededEvent|eventId" src/farmbench/tools/registry/events.ts`
- reads of `events.ts`, `events-breadth.ts`, `market-system.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `events.json`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified all five findings against the current tree. No runtime probe (no dispatcher probe
authorized); the seed-42 setup is kept as historical context only.

What was re-verified (source-verified):

- `price_spike` catalog row, `duration_ticks: 1` (`events.json:31-39`).
- `armCatalogEvent` morning start and tick arithmetic (`events.ts:361-414`); `isEventActive` is
  half-open `[startTick, expiresAtTick)` (`events.ts:460-471`).
- `stepMarketPrices` evening-only advance and joint `pricesCents`/`basePricesCents` write
  (`markets.ts:498-572`); overlay and notice in `market-system.ts:332-412`.
- `EVENT_MAGNITUDE_CEILING = 1.5`, price-spike band and midpoint (`events-breadth.ts:28`,
  `:56-77`); severity 0.4 (`events.ts:438-444`); campaign `rawSeverity` (`events.ts:895`).
- `sell_spot` phase `E` (`markets-tool-sell-spot.ts:129`); `sell_direct` phase `M/A/E` and
  `marketPrice` pricing (`market-channels.ts:412-415`, `:1052-1060`).
- `recordMarketClose` copies the overlaid `pricesCents` into history (`markets.ts:78-94`);
  calibration reads it (`marketing-plan.ts:126-151`).

Corrections: `F04-1` (armed spikes are capturable through M/A/E direct channels because the
overlay lingers; High -> Medium) and `F04-2` (the quote does not revert at expiry but at the next
evening recompute; High -> Medium).

Could not verify: a natural seed-42 `price_spike` roll and realized cash from a captured spike
(no runtime probe).

Queries used: `grep` for `price_spike`, `armCatalogEvent|createEventSystem|eventSeverityMagnitude`,
`EVENT_MAGNITUDE_CEILING|price_spike`, `phase: 'E'|IGNORED_SALE_PRICE_ARGS`,
`isEventActive`, `recordMarketClose|MARKET_CLOSE_HISTORY_LIMIT`,
`delivery_slots|deliverySlots`, `spotQuoteForLot|marketPrice\(`, `rawSeverity`; direct reads of
`events.json`, `events.ts`, `events-breadth.ts`, `market-system.ts`, `markets.ts`,
`markets-tool-sell-spot.ts`, `market-channels.ts`, `markets.json`, `clock.ts`.

Enhancement dispositions: confirmed 3, corrected 2, invalidated 0, superseded 0, needs-runtime 0,
new 0. Evidence classes: source-verified 5, committed-artifact 0, runtime-probed 0,
historical 0.
