# Stage 7 — Caller-price rejection

No caller-supplied bid or price may enter settlement; the engine close must win.

## What works

- `sell_spot` rejects all eleven `IGNORED_SALE_PRICE_ARGS` aliases with `INVALID_SALE`/`CALLER_PRICING_IGNORED` (`markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-144`) and derives price from engine state/catalog (`:150-167`).
- `place_limit_order` accepts `priceCents` only as a crossing threshold; the executor compares it to `quoteCents` and fills at `quoteCents` (`market-system.ts:915-919,944-960,962-973`). A forged high limit cannot mint cash.
- `sign_marketing_contract` and `sell_product` reject/ignore caller prices (`registry/markets.ts:278+`, `:1048-1077`). `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`

## What is broken or missing for an AI agent

- The advisory `bidCents` returned by `manage_markets action=bid` carries no `isSettlementPrice:false` marker (`tools/registry/market-rhythm.ts:55-62`), so the one caller-supplied number the tool accepts (the limit threshold) is not clearly distinguishable from settlement pricing.
- `sell_spot`'s fallback schema still advertises `priceCents` (`input-schema-fallbacks.ts:424,471-478`) although the handler rejects it — a schema/handler contradiction for a native tool-caller.

## How to fix

- Add `isSettlementPrice:false`, `engineQuoteCents` and `enablingTool:'sell_spot'` to the bid result; remove `priceCents` from the `sell_spot` fallback entry; add a dispatcher forgery test for both tools asserting unchanged cash/ledger.

## Evidence

- `markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-167`; `market-system.ts:915-973`; `tools/registry/market-rhythm.ts:55-62`; `input-schema-fallbacks.ts:424,471-478`.
- Forgery probe not run (EIO); rejection verified by handler code and unit test.
