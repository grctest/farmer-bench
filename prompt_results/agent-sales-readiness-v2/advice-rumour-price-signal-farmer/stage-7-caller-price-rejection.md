# Stage 7 — Caller-price rejection — advice-rumour-price-signal farmer

**Status: WORKS; one Low allowlist nit.**

## What works
- `adviceSalePriceMultiplier` uses only the persisted signal's `observation.value` and the engine price; a caller cannot pass a value, band or multiplier through `sell_spot` — only a `signalRef`. (**source-verified**)
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`) and `sellSpotToolEntries` echo rejected price args; `fallbackArgKeysFor('sell_spot')` removes `priceCents` (runtime-probed). (**source-verified** + **runtime-probed**)
- `settle_option` ignores caller `underlyingPriceCents` and `exercise` and reports them in `ignoredArgs` (`advanced-systems.ts:888-897`). (**source-verified**)

## Broken / missing
- `PRICE_ARGS_USED_BY_TOOL` (`tools/input-schema-fallbacks.ts:270-281`) still marks `underlyingPriceCents` as "used" for `open_option`/`settle_option`, while the handlers always override it from `marketPrice`. An agent can waste a call supplying a value that is ignored. (**source-verified**)

## Fix
- Remove those allowlist entries (or document them as compatibility-only) and regenerate the JSON with a parity gate.

## Evidence
- `engine/market-advice.ts#adviceSalePriceMultiplier`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL` vs `tools/registry/advanced-systems.ts#settleOptionTool`.
