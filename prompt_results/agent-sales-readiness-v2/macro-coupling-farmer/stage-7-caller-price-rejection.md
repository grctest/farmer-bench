# Stage 7 — Caller-price rejection — macro-coupling farmer

**Status: WORKS at settlement; one Low raw-JSON parity nit.**

## What works
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`) plus `sellSpotToolEntries` (`tools/registry/markets-tool-sell-spot.ts:52,95,194`) reject caller sale prices and echo them in `ignoredArgs`. Input order prices are derived from catalog + state, never caller input. (**source-verified**)
- `fallbackArgKeysFor('sell_spot')` removes `priceCents` from the provider-facing schema; runtime probe confirms it is absent. (**source-verified** + **runtime-probed**)
- `buy_futures`/`close_position` never read a caller price; `open_option`/`settle_option` ignore it (see the options pack). (**source-verified**)

## Broken / missing
- Raw `tools/input-schema-fallbacks.json` still lists `priceCents` for `sell_spot`; it is filtered before exposure, so this is a Low parity issue, not a settlement exploit. (**source-verified**)

## Fix
- Regenerate the raw JSON from `fallbackArgKeysFor` and add a parity gate against the emitted tool schemas.

## Evidence
- `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` → `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Design anchor: `lat.md/events-markets.md#Markets and prices` (forged quote cannot move cash).
