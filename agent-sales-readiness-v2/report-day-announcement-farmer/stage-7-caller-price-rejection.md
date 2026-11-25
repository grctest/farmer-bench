# Stage 7 — Caller-price rejection

A forged post-report price must not override the engine quote; advisory reads must be distinguishable from settlement prices.

## What works

- `sell_spot` rejects the full `IGNORED_SALE_PRICE_ARGS` alias set (`markets.ts:91-103`) with `INVALID_SALE`/`CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:96-101,132-144`) and derives price from engine state/catalog (`:150-167`).
- `sign_marketing_contract` rejects caller `price`/`priceCents` (`registry/markets.ts:278+`); `place_limit_order` stores a threshold only and the Night executor fills at `quoteCents` (`market-system.ts:915-973`). `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`

## What is broken or missing for an AI agent

- `manage_markets action=bid` returns a bare `bidCents` (±2% noisy quote from `cashBidCents`, `market-rhythm.ts:137-152`) with no `isSettlementPrice:false` marker or `enablingTool:'sell_spot'` (`tools/registry/market-rhythm.ts:55-62`), so an agent planning a report-day margin can mistake the bid for the post-report settlement quote.
- The fallback schema advertises `priceCents` for `sell_spot` (`tools/input-schema-fallbacks.ts:424,471-478`) although the handler rejects it — safe, but a contradictory contract.

## How to fix

- Add `isSettlementPrice:false`, `engineQuoteCents` and `enablingTool:'sell_spot'` to the `action=bid` result; remove `priceCents` from the `sell_spot` fallback schema and keep the alias rejection with `ignoredArgs`.

## Evidence

- `markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-167`; `market-rhythm.ts:137-152`; `tools/registry/market-rhythm.ts:55-62`; `market-system.ts:915-973`; `input-schema-fallbacks.ts:424,471-478`.
- Forgery probe not run (EIO); rejection verified by handler code.
