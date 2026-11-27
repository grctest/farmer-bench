# Stage 7 — Caller-price rejection

A caller must not be able to inject its own "spike price" into settlement.

## What works

- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:91-103`) enumerates eleven price aliases; `sell_spot` rejects any present alias with `INVALID_SALE`/`CALLER_PRICING_IGNORED` and `ignoredArgs` (`markets-tool-sell-spot.ts:96-101,132-144`) and derives price from `counterpartySalePriceCents`/catalog (`:150-167`).
- `settledLotPriceCents` takes both its inputs from engine state (`market-sale-paths.ts:101-194`); no sale caller can set `marketPriceCentsPerUnit` or lot settled value. `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`

## What is broken or missing for an AI agent

- The generated fallback schema still advertises `priceCents` for `sell_spot`: `COMMON_TOOL_ARG_KEYS` includes it (`input-schema-fallbacks.ts:424`) and `fallbackArgKeysFor` merges it into every generated schema (`:471-478`); the sell-spot tool has no hand-written schema, so `registry.ts:378-397` publishes the generated one. A schema-conformant "pass the observed spike price" call burns a round on a rejection.
- The prompt says any caller `priceCents` is "ignored" (`providers/prompt.ts:113`) whereas the handler actually rejects the call — a minor wording mismatch.

## How to fix

- Remove `priceCents` from the `sell_spot` fallback entry (or give it a hand-written closed schema with `crop`, `lotId`, `quantity`/`qty`, `scheduleHaul`), align the prompt wording with the `ignoredArgs` rejection, and add a schema/handler agreement test.

## Evidence

- `markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-167`; `input-schema-fallbacks.ts:424,471-478`; `registry.ts:378-397`; `prompt.ts:113`; `market-sale-paths.ts:101-194`.
- Forgery probe not run (EIO); rejection verified by handler code.
