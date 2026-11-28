# Stage 7 — Caller-price rejection — price-forecast farmer

**Status: WORKS; Low raw-JSON parity nit.**

## What works
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`) and `sellSpotToolEntries` (`tools/registry/markets-tool-sell-spot.ts:52,95,194`) reject caller prices and echo `ignoredArgs`; the engine quote from `spotQuoteForLot` is authoritative. (**source-verified**)
- Calibration values are derived from the submitted forecast and replayed closes, never from a caller-supplied "actual" price. (**source-verified**)
- `fallbackArgKeysFor('sell_spot')` removes `priceCents` from the live schema (runtime-probed). (**runtime-probed**)

## Broken / missing
- Raw `tools/input-schema-fallbacks.json` still lists `priceCents` for `sell_spot`; filtered at runtime, so only a parity nit. (**source-verified**)

## Fix
- Regenerate raw JSON from the TS filter and pin parity in a gate.

## Evidence
- `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` → `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Design anchor: `lat.md/events-markets.md#Markets and prices` (forged quote cannot move cash).
