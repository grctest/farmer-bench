# Stage 5 — Provenance registers — limit-order-price-provenance farmer

**Status: GAP — registers validate the catalog but do not back engine base prices, and provenance is not surfaced.**

## What works
- `PROVISIONAL_REGISTER` (`catalog/provisional.ts:53`) and `SOURCE_REGISTER` (`catalog/source-register.ts:40`) are assembled into the catalog bundle and validated (`catalog/loader.ts:295-305`); `SOURCE_REGISTER` also backs calibration band lookups (`validity/calibration.ts:1174,1592`). (**source-verified**)
- `marketPriceProvenance` (`engine/markets.ts:422-430`) resolves a crop's recorded provenance with a documented fallback. (**source-verified**)
- Design anchor: `lat.md/catalog-domains.md#Catalog domains#Registers and realism data`. (**source-verified**)

## Broken / missing
- No `BASE_PRICES_CENTS` / `code-literal:markets.ts` row exists in either register; the fallback self-citation is unbacked by catalog data. (**source-verified**)
- A repo-wide search finds **no caller** of `marketPriceProvenance`: `priceProvenance` is written into market state but never surfaced by `buildObservation` or a quote tool. An agent cannot actually check base-price attribution. (**source-verified**)

## Fix
- Add register rows for the fallback literals; call `marketPriceProvenance(crop)` from `get_observation`/quote tools and emit `sourceId`, `confidence` and `citation` per price.

## Evidence
- `catalog/provisional.ts#PROVISIONAL_REGISTER`, `catalog/source-register.ts#SOURCE_REGISTER`, `engine/markets.ts#marketPriceProvenance` (no callers in `src/`); `engine/observe.ts#buildObservation` (no provenance field).
