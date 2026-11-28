# Findings and fixes — spot-sale anti-mint farmer (current-source re-run)

Severity: high if a caller-controlled assertion can change cash/NAV, medium if it can mislead an agent about cash or breach an engine-wide invariant, low for feedback/diagnostic drift. All findings below are **source-verified** unless labeled otherwise. Every claimed gap was re-opened against current `src/`; items fixed since the earlier sweep are marked **RESOLVED** rather than counted as open.

## Open findings

### F-01 — `sellSpotLot` still accepts a caller price up to 2× the authoritative quote — Medium
`src/farmbench/engine/markets.ts:794-928`: the `priceCentsPerUnit` argument is used whenever it is ≤ `spotQuoteForLot(...).priceCentsPerUnit * 2` and the lot is not sample grade (`:849-856`). The public `sell_spot` tool passes only engine-derived `effectivePrice` (`tools/registry/markets-tool-sell-spot.ts:613-635`), so no public-tool caller mints cash; but the helper is publicly re-exported (`public/engine.ts:817`) with many live callers (`marketing-contracts.ts:1146`, `market-system.ts:1347`, `logistics.ts:1764`, `community.ts:582,926`, `advanced-systems.ts:625`, `lease-engine.ts:1113`, `markets.ts:181,624`) and the engine-wide anti-mint rule is not absolute.
**Fix:** remove the price parameter from `sellSpotLot` and settle unconditionally at `authoritativeQuote.priceCentsPerUnit`; keep any premium as an engine-derived adjustment inside `spotQuoteForLot` (`markets.ts:721-791`). Update the callers above.

### F-03 — Two different quotes in observation — Medium
`engine/observe-views.ts:625-630` computes `netQuoteCentsPerUnit` from base × grade discount × standing multiplier, while `:649,672-673` publishes the authoritative `spotQuoteCentsPerUnit` from `spotQuoteForLot`. The former ignores lot value, quality index and delivery-miss penalties applied by `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`).
**Fix:** remove `netQuoteCentsPerUnit` or rename it `advisoryNetQuoteCentsPerUnit` and document that only `spotQuoteCentsPerUnit` reconciles to cash.

### F-04 — No per-sale reconciliation artifact in `sell_spot` — Medium
`markets-tool-sell-spot.ts:751-819` reports prices and fees but no quote-to-cash variance, unlike `settle_elevator` (`logistics.ts:1838-1863`).
**Fix:** compute `cashDeltaCents` from `accountBalanceCents` before/after and echo `{expectedCashDeltaCents, actualCashDeltaCents, varianceCents}`; fail closed on nonzero variance.

### F-05 — Finished-good price aliases silently ignored — Medium
`FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`) is only echoed in `ignoredArgs` at `:685`, unlike the hard `INVALID_SALE` for `PRODUCT_PRICE_ARGS` (`tools/livestock/registry-livestock-sales.ts:389-402`) and spot aliases.
**Fix:** reject with `INVALID_SALE`/`CALLER_PRICING_IGNORED` in `sell_product` and drop those keys from its generated schema.

### F-06 — Caller-price rejection does not name an enabling tool / misses one alias — Low
`markets-tool-sell-spot.ts:187-199` returns `field`/`ignoredArgs` but no `enablingTool`/`quoteField`. Also `priceCentsPerBu` is absent from `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`), so it is silently ignored rather than rejected.
**Fix:** add `enablingTool:'sell_spot'`, `quoteField:'spotQuoteCentsPerUnit'` to the rejection payload and add `priceCentsPerBu` to the ignored set.

## Resolved since the earlier sweep (do not re-count)

- **F-02 (provider schema advertised `priceCents`) — RESOLVED.** `fallbackArgKeysFor` (`tools/input-schema-fallbacks.ts:881-900`) now filters `REJECTED_PRICE_ARG_KEYS` (`:257-267`). **runtime-probed:** `fallbackArgKeysFor('sell_spot').includes('priceCents') === false`. The committed JSON (`tools/input-schema-fallbacks.json`) still lists it in raw `tools.sell_spot` — **committed-artifact** drift only; regenerate the JSON for tidiness.
- **Earlier spot-quote drift — RESOLVED for `spotQuoteCentsPerUnit`:** sourced from `spotQuoteForLot` at observation (`observe-views.ts:649`) and settlement (`markets.ts:838`). The surviving drift is the separate `netQuoteCentsPerUnit` field (F-03).

## Confirmed working (no fix required) — all source-verified

- Hard caller-price rejection before mutation: `markets-tool-sell-spot.ts:187-199`.
- `counterpartySalePriceCents` (`market-system.ts:1040-1061`) and `settledLotPriceCents` (`market-sale-paths.ts:205-290`) are both on the live spot path.
- `spotSaleFrictionCents` (`transaction-friction.ts:312-337`) is applied to cash at `markets-tool-sell-spot.ts:643-675`.
- `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:176`) is hard-rejected at `:389-402`.
- `sellSpotLot` consumes the named lot and posts a balanced ledger entry (`markets.ts:870-910`).
- `sell_spot` is registered and dispatcher-routable (`markets-tool-sell-spot.ts:99`, `markets.ts:217`, `tools/registry.ts`).

## Fix order

1. F-01 (engine invariant) — remove the price argument from `sellSpotLot`.
2. F-03 and F-04 — make reconciliation unambiguous for the agent.
3. F-05 and F-06 — consistent caller feedback across sale tools.
