# Stage 7 — Caller-price rejection — supply-shock-pricing farmer

**Status: WORKS at settlement; one low-severity schema-provenance nit remains.**

## What works
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`) enumerates caller price aliases; `sellSpotToolEntries` filters them from input and echoes them in `ignoredArgs` (`tools/registry/markets-tool-sell-spot.ts:52,95,194`). Sale price comes from the engine quote. (**source-verified**)
- `fallbackArgKeysFor` (`tools/input-schema-fallbacks.ts:881-899`) removes rejected price keys from the live schema; runtime check shows `sell_spot` no longer exposes `priceCents`. (**source-verified** + **runtime-probed**)
- `place_limit_order` legitimately keeps `priceCents` as a crossing threshold (`markets.ts:337`); `settleLimitOrdersNight` executes at the engine close, not the caller number (`:1300-1302,1346-1357`). (**source-verified**)

## Broken / missing
- The raw source `tools/input-schema-fallbacks.json` still lists `priceCents` under `tools.sell_spot`; it is filtered before the agent sees it, so this is now a Low provenance/consistency nit, not an exploitable surface. (**source-verified**)

## Fix
- Regenerate the raw JSON from `fallbackArgKeysFor` and add a parity gate so source and emitted schemas cannot drift.

## Evidence
- `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` → `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` ignoredArgs; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Design anchor: `lat.md/events-markets.md#Markets and prices` (all quotes state-derived).
