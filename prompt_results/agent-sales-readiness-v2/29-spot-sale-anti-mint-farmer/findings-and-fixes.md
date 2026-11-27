# Findings and fixes — spot-sale anti-mint farmer

Severity is ranked by whether a caller-controlled assertion can change cash/NAV (high), mislead an agent about cash (medium), or only degrade diagnostics (low). All findings are **source-verified**; no runtime probe was completed (see README).

## F-01 — Engine `sellSpotLot` accepts a caller price up to 2× the authoritative quote — Medium

`src/farmbench/engine/markets.ts:815,838-856`: `sellSpotLot` settles from its `priceCentsPerUnit` argument whenever it is ≤ `spotQuoteForLot(...).priceCentsPerUnit × 2` and the lot is not sample grade. `sell_spot` never supplies a caller price (`tools/registry/markets-tool-sell-spot.ts:187-199,613-635`), so the public tool path is safe, but the engine-level anti-mint rule is not absolute.
**Fix:** remove the price parameter from `sellSpotLot` and settle unconditionally at `authoritativeQuote.priceCentsPerUnit`; keep any premium as an engine-derived adjustment inside `spotQuoteForLot` (`markets.ts:721-791`). Update all live callers (`markets.ts:690`, `lease-engine.ts:1117`, `advanced-systems.ts:625`, `community.ts:582,926`, `market-channels.ts:958`, `logistics.ts:1764`, `marketing-contracts.ts:1146`).

## F-02 — Provider schema advertises `priceCents` for `sell_spot` — Medium

`tools/input-schema-fallbacks.ts:257-267` already knows the rejected keys, yet the generated `"sell_spot"` schema entry still includes `priceCents`. The handler rejects it at `markets-tool-sell-spot.ts:187-199`.
**Fix:** generate the `sell_spot` schema from the handler's accepted keys minus `REJECTED_PRICE_ARG_KEYS`; keep `lotId`, `crop`, `quantity`, `scheduleHaul`, `destination`, `deliveryDay`, `signalRef`.

## F-03 — Two different quotes in observation — Medium

`observe-views.ts:624-629` computes `netQuoteCentsPerUnit` from base × grade discount × standing multiplier, while `:648,671-672` publishes the authoritative `spotQuoteCentsPerUnit` from `spotQuoteForLot`. The former ignores lot value, quality index and delivery-miss penalties applied by `settledLotPriceCents` (`market-sale-paths.ts:205-290`).
**Fix:** remove the legacy field or rename it `advisoryNetQuoteCentsPerUnit` and document that only `spotQuoteCentsPerUnit` reconciles to cash.

## F-04 — No per-sale reconciliation artifact in `sell_spot` — Medium

`markets-tool-sell-spot.ts:751-819` reports prices and fees but no quote-to-cash variance, unlike `settle_elevator` (`logistics.ts:1838-1863`).
**Fix:** compute `cashDeltaCents` from `accountBalanceCents` before/after and echo `{expectedCashDeltaCents, actualCashDeltaCents, varianceCents}`; fail closed on nonzero variance as elevator settlement does.

## F-05 — Finished-good price aliases silently ignored — Medium

`FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`) is only echoed in `ignoredArgs` at `:685`, unlike the hard `INVALID_SALE` for `PRODUCT_PRICE_ARGS` (`livestock-sales.ts:389-402`) and spot aliases.
**Fix:** reject with `INVALID_SALE`/`CALLER_PRICING_IGNORED` in `sell_product` and drop those keys from its generated schema.

## F-06 — Caller-price rejection does not name an enabling tool — Low

`markets-tool-sell-spot.ts:187-199` returns `field`/`ignoredArgs` but no `enablingTool` or pointer to the quote read.
**Fix:** add `enablingTool:'sell_spot'`, `quoteField:'spotQuoteCentsPerUnit'` to the rejection payload.

## Confirmed working (no fix required)

- Caller price rejection is a hard early return before certification/ledger mutation (`:187-199`).
- `counterpartySalePriceCents` (`market-system.ts:1040-1061`) and `settledLotPriceCents` (`market-sale-paths.ts:205-290`) are both on the live spot path.
- `spotSaleFrictionCents` (`transaction-friction.ts:312-337`) is applied to cash at `:649-675`.
- `PRODUCT_PRICE_ARGS` (`livestock-sales.ts:176-185`) is hard-rejected at `:389-402`.
- `sellSpotLot` consumes the named lot and posts a balanced ledger entry (`markets.ts:870-910`).
- `settle_elevator`, not a notice-only tool, is a real cash writer; `sell_spot` is registered in the global registry (`tools/registry.ts:161`).

## Fix order

1. F-01 (engine invariant) and F-02 (schema) — remove the misleading price surface.
2. F-03 and F-04 — make reconciliation unambiguous for the agent.
3. F-05 and F-06 — consistent caller feedback across sale tools.
