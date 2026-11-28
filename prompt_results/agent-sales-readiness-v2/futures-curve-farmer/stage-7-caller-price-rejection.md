# Stage 7 — Caller-price rejection — futures-curve farmer

**Status: WORKS — the engine curve quote wins.**

## What works
- `buy_futures` derives entry from `futuresQuoteCents` and never reads a caller price; `close_position` derives exit from `futuresMarkPriceCents`. `IGNORED_SALE_PRICE_ARGS` includes `priceCents`, `markCents` and related aliases (`engine/markets.ts:118-130`). (**source-verified**)
- `get_futures_curve` is read-only and derives every quote from the live market close. (**source-verified**)

## Broken / missing
- No functional gap. `buy_futures` does not echo ignored caller price args in its response (minor observability nit, as in the margin pack). (**source-verified**)

## Fix
- Optionally add `ignoredArgs` to the futures tool responses for consistency with `sell_spot`.

## Evidence
- `tools/registry/markets.ts#buy_futures`, `#close_position`; `engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`, `#IGNORED_SALE_PRICE_ARGS`.
- Design anchor: `lat.md/validity.md` (probe-backed expiry-dependent price, not a spot stand-in).
