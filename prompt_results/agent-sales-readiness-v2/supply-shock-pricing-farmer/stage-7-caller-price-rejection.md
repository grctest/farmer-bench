# Stage 7 — Caller-price rejection

WORKS: engine-derived quote wins; one schema surface still noisy..

## What works

- `placeInputOrder` ignores `supplierStockUnits` and reports it in `ignoredArgs` (`input-market.ts:618-619,948`); unit price is derived from catalog base × shock × macro × standing × bulk tier.
- `sell_spot` rejects caller price aliases via `IGNORED_SALE_PRICE_ARGS` and the generated schema filters them through `REJECTED_PRICE_ARG_KEYS` (`markets.ts:113-130`; `input-schema-fallbacks.ts:256-267,881-899`).

## What is broken or missing for an AI agent

- The raw fallback JSON still lists `priceCents` under `tools.sell_spot`; only the TS `fallbackArgKeysFor` filter removes it (`input-schema-fallbacks.json` vs `.ts:881-899`). A consumer reading the raw artifact sees a rejected arg.

## How to fix

- Regenerate the JSON from `fallbackArgKeysFor` and pin raw-artifact parity in `tests/unit/tool-schema-parity.test.ts`.

## Evidence

- Source-verified: `input-market.ts:618-619,948`; `markets.ts:113-130`; `input-schema-fallbacks.ts:256-267,881-899`; raw JSON key `tools.sell_spot` contains `priceCents`.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
