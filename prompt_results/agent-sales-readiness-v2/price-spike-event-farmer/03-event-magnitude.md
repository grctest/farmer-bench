# 03 — Event magnitude

**Question:** does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a
cosmetic value?

**Result:** the ceiling is real and the low-severity price spike produces a
**1.32×** multiplier — a meaningful bump in the quote, not a cosmetic value.

## What works

- `EVENT_MAGNITUDES.price_spike` is `{ low: 0.45, high: 1.15 }` and
  `eventMagnitude` uses the band midpoint `0.8`
  (`src/farmbench/engine/events-breadth.ts:28,56-73`).
- `EVENT_MAGNITUDE_CEILING = 1.5` (`src/farmbench/engine/events-breadth.ts:77`).
- `createMarketSystem` computes
  `rawMagnitude = eventMagnitude('price_spike', 'low') * eventSeverityMagnitude(event)`.
  For a natural low-severity spike, `eventSeverityMagnitude` is `0.4`
  (`src/farmbench/engine/events.ts#eventSeverityMagnitude`), so
  `rawMagnitude = 0.8 * 0.4 = 0.32`; the ceiling allows at most `0.5`, so
  `spikeMultiplier = 1 + 0.32 = 1.32` (`src/farmbench/engine/market-system.ts:505-516`).
- The multiplier is applied to the unshocked base prices on every tick
  (`marketAfterEvent`), so the quote is genuinely marked up while the event is
  live. `runtime-probed`:
  - armed low-severity spike: corn `basePricesCents` 458 → `pricesCents` 605,
    `spikeMultiplier: 1.32` (`probes/probe-price-spike-loop.seed1.out`);
  - natural seed-7 spike: corn base 468 → 618, `spikeMultiplier: 1.32`
    (`probes/probe-natural-roll.seed7.out`).
- A campaign step (`derecho_recovery`, `price_spike` severity 0.6 → event
  severity `medium`) produces `eventSeverityMagnitude = 0.7`, so
  `rawMagnitude = 0.56`, clamped to the `0.5` ceiling → `spikeMultiplier = 1.5`.
  The ceiling is therefore reachable and binding, not merely cosmetic.

## What is broken or missing for an AI agent

1. **The bump is market-wide, not grain-specific.** `createMarketSystem` maps
   the multiplier across every entry in `basePrices`
   (`Object.entries(basePrices)` at `market-system.ts:519-530`), including
   livestock, flowers, hay and silage. The event readout does not say which
   products are affected, so an agent cannot tell that a "price spike" also
   reprices its cattle and flower quotes.
2. **Catalog severity is fixed `low`.** The natural event's `severity` is
   always `low` (0.4), so the published band `0.45–1.15` is not used to vary
   the event; the realised multiplier is always `1.32` unless staged/compounded.
   The ceiling of `1.5` is only reached by campaign/compound events, which may
   be fine but is not described in the docs for the natural price spike.
3. **No published magnitude in the event list.** `get_events` default rows do
   not carry `magnitude` or `spikeMultiplier`; the agent must call
   `get_events_summary` or compute from `basePricesCents`/`pricesCents`.

## Fix

- If the spike is meant to be commodity-only, target the grain/commodity
  entries rather than all of `basePrices` in `createMarketSystem`, or publish
  an `affectedProducts` list and say so in `lat.md/events-markets.md#Events`.
- Consider deriving the multiplier from the published `0.45–1.15` band and
  `rawSeverity` rather than a fixed midpoint × severity for natural events
  (the code already supports `rawSeverity` in `eventMagnitude`).
- Add `magnitude` and `spikeMultiplier` to the event summary/readout used by
  `get_events` / `get_input_market`.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Event magnitude and breadth`.
- `source-verified`: `events-breadth.ts#eventMagnitude`,
  `events-breadth.ts#EVENT_MAGNITUDE_CEILING`,
  `events.ts#eventSeverityMagnitude`,
  `market-system.ts#createMarketSystem`.
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-natural-roll.seed7.out`.
