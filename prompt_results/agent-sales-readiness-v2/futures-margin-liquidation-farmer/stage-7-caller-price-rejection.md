# Stage 7 — Caller-price rejection — futures-margin-liquidation farmer

**Status: WORKS — entry, mark and exit are engine-derived.**

## What works
- `buy_futures` never reads a caller price: it calls `futuresQuoteCents(market, crop, deliveryDay, ...)` for entry (`tools/registry/markets.ts:868-877`). `IGNORED_SALE_PRICE_ARGS` covers `priceCents`, `markCents`, etc. (`engine/markets.ts:118-130`). (**source-verified**)
- `close_position` uses `futuresMarkPriceCents(market, position, ...)`, not a caller mark (`:1001-1008`). (**source-verified**)
- Nightly mark and expiry settlement both derive from `marketPrice`/`futuresMarkPriceCents`. (**source-verified**)

## Broken / missing
- No functional gap. `buy_futures` does not echo ignored price args in `data` (unlike `sell_spot`), so a caller-supplied price fails silently rather than being reported. Minor observability nit, not a security issue. (**source-verified**)

## Fix
- Optionally echo `ignoredArgs` in `buy_futures`/`close_position` responses for consistency with other sale tools.

## Evidence
- `tools/registry/markets.ts#buy_futures`, `#close_position`; `engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`, `#IGNORED_SALE_PRICE_ARGS`.
