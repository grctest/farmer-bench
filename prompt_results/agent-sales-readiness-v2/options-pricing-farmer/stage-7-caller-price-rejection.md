# Stage 7 — Caller-price rejection

WORKS at handlers; schema allowlist is stale..

## What works

- `settle_option` accepts `underlyingPriceCents`/`exercise` for compatibility but ignores both and reports `ignoredArgs` (`advanced-systems.ts:883-897`); `open_option` filters `IGNORED_SALE_PRICE_ARGS` and computes premium from engine market (`:704-722`).

## What is broken or missing for an AI agent

- `PRICE_ARGS_USED_BY_TOOL` keeps the rejected argument expressible (`input-schema-fallbacks.ts:270-281,881-899`), contradicting the handler description.

## How to fix

- Sync the allowlist to handler reads and add a schema-parity regression.

## Evidence

- Source-verified: `advanced-systems.ts:704-722,883-897`; `input-schema-fallbacks.ts:270-281,881-899`; `markets.ts:113-130`.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
