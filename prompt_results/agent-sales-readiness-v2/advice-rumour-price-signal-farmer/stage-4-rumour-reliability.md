# Stage 4 - Rumour reliability

Does `RUMOUR_RELIABILITY` apply published bands, and does
`seededBriefingRumours` actually emit them on a live path?

**Verdict: Partially functional - bands are real, but rumours are
briefing-only.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Bands | price 0.45, local_yield 0.6, elevator_queue 0.7, contractor 0.65, land/equipment 0.75, programme deadline 0.5, weather 0.35 | `src/farmbench/engine/info-network.ts:173-190` |
| Item | `confidence = band × seeded draw`, plus `reliability`/`calibratedReliability`, staleness, `stateChange: false` | `src/farmbench/engine/info-network.ts:216-260` |
| Price claim | direction seeded from the last two closes on/before the claim day, truth draw vs band | `src/farmbench/engine/info-network.ts:262-320` |
| Emission | `get_observation` appends one item per tag | `src/farmbench/tools/registry/observe.ts:347-353` |
| Tags | stable seven-tag list | `src/farmbench/engine/info-network.ts:332-341` |

## Trace

The bands are real and used twice: as the `reliability`/`calibratedReliability`
fields and inside the price-claim accuracy draw. The briefing emits one item
per tag each day from the `advice` RNG stream. But the item is an observation
only: `stateChange` is always false, it is not persisted, and no engine
consumer (advice request, price signal, negotiation, sale) reads it. The
`confidence` field is `band × uniform draw`, so it is a reproducibility key,
not a calibrated probability - the code says so itself
(`src/farmbench/engine/info-network.ts:203-208`).

## What works

- Published bands applied per tag; price claims are grounded in recorded
  closes rather than invented.
- Staleness is measured against the claim day.

## What is broken

- Rumours never feed a signal or a sale (AR-1). Compared with price advice -
  which can move a `sell_spot` quote within 1% - the rumour layer is
  notice-only.
- A price claim needs at least two recorded closes, so the first briefings of
  a year carry none, and an old pair can be arbitrarily stale (AR-3).

## Fix

Route a rumour into the advice/signal pipeline (e.g., a rumour can seed a
pending request with the band-derived noise), or persist the rumour in state so
it can be referenced by `signalRef`. Otherwise label `confidence` as
`seededDraw` and stop presenting it as a probability.

## Evidence class

source-verified.
