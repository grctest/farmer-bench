# Stage 7 — Caller-price rejection

A forged caller price must never enter settlement; the engine-derived close must win.

## What works

- `[src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS]` (`markets.ts:91-103`) lists eleven price-like aliases. `sell_spot` computes `attemptedSpotPriceArgs(input)` and rejects any of them with `INVALID_SALE` / `CALLER_PRICING_IGNORED` and an `ignoredArgs` payload (`markets-tool-sell-spot.ts:96-101,132-144`) — v1's "exact alias only" gap is fixed.
- Price is then assigned solely from `counterpartySalePriceCents` or the crop catalog fallback (`markets-tool-sell-spot.ts:150-167`); `sign_marketing_contract` rejects caller prices too (`registry/markets.ts:278+`).
- `place_limit_order` accepts `priceCents` only as a crossing threshold (`registry/markets.ts:255`), and the nightly executor compares it to the engine quote and fills at `quoteCents` (`market-system.ts:915-919,944-960,962-973`). `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`

## What is broken or missing for an AI agent

- The fallback schema still advertises `priceCents` for `sell_spot`: `COMMON_TOOL_ARG_KEYS` includes it (`tools/input-schema-fallbacks.ts:424`) and `fallbackArgKeysFor` merges it into every generated schema (`:471-478`); `sell-spot` declares no hand-written `inputSchema`, so `registry.ts:378-397` uses the generated one. A schema-conformant "pass the observed price" call is rejected rather than honoured — safe, but a misleading contract.

## How to fix

- Remove `priceCents` from the per-tool fallback entry for `sell_spot` (and stop the global merge for tools that reject it), or give `sell_spot` a hand-written closed schema with `crop`, `lotId`, `quantity`/`qty`, `scheduleHaul`; keep the `ignoredArgs` rejection and add a schema/handler agreement test.

## Evidence

- `markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-144,150-167`; `registry/markets.ts:233-271`; `market-system.ts:915-973`; `input-schema-fallbacks.ts:424,471-478`; `registry.ts:378-397`; `prompt.ts:113`.
- Forgery probe not run (EIO); rejection verified by handler code and caller chain.
