# Stage 6 — Caller-price rejection — limit-order-price-provenance farmer

**Status: WORKS — execution price is engine-derived.**

## What works
- `place_limit_order` stores `priceCents` only as the crossing threshold (`markets.ts:337`), and `settleLimitOrdersNight` compares it to `marketPrice(market, crop)` before filling at that engine quote (`:1300-1322`). A forged limit price cannot mint cash above the close. (**source-verified**)
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`) rejects caller prices on spot/option paths; `fallbackArgKeysFor('place_limit_order')` legitimately retains `priceCents` because the handler reads it as a threshold. (**source-verified** + **runtime-probed**)
- Design anchor: `lat.md/validity.md`, `lat.md/events-markets.md#Markets and prices` (all quotes state-derived). (**source-verified**)

## Broken / missing
- No functional gap in rejection. The remaining issue is that the engine quote used for the fill is not the grade-adjusted authority (stage 3). (**source-verified**)

## Fix
- Keep threshold semantics; swap the execution price source to `spotQuoteForLot` (stage 3).

## Evidence
- `tools/registry/markets.ts#place_limit_order`; `engine/market-system.ts#settleLimitOrdersNight`; `engine/markets.ts#IGNORED_SALE_PRICE_ARGS`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
