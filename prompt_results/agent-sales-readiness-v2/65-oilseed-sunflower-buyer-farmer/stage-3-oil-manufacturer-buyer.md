# Stage 3 - Oil-manufacturer buyer

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/markets/markets.json` (oil_crush ~137-142, spot_elevator/direct channels), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` sunflower (375-379).

## What works

- `markets.json` contains an `oil_crush` channel that lists `sunflower` and declares `unit_by_crop: { sunflower: "lb" }`, so the oil-manufacturer outlet is a real catalog channel routed through `sell_direct`.
- The sunflower market profile is on a pound basis (25 c/lb), so the ¢/lb quote reaches settlement rather than being re-expressed as a bushel price; the direct-channel path passes the engine quote to `settledLotPriceCents`.
- The catalog crop base price (25 c/lb) overrides the literal in live runs.

## What is broken

The oil-crush premium is just the channel's catalog percentage applied by `channelPremiumPct`; there is no separate oil-manufacturer pricing term (e.g. crush margin) or capacity distinct from the generic direct capacity.

## Fix

Add an oil-buyer-specific price/capacity record if the oil channel is meant to behave differently from a generic direct buyer.
