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
