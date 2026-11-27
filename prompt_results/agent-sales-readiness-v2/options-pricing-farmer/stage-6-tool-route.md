# Stage 6 — Tool route

WORKS: both routes mutate state and post cash; caller price is rejected..

## What works

- `open_option` validates contract/side/quantity/strike, derives engine underlying and posts premium (long debit, short credit minus margin), then resyncs cash (`advanced-systems.ts:673-856`).
- `settle_option` resolves position, derives exercise from moneyness at the engine close, posts realized cash and margin release (`advanced-systems.ts:860-930`).
- Mechanic scenario `futures_options_settlement` seed 1 records `ledgerBalanced: true` with a 3,572c cash flow.

## What is broken or missing for an AI agent

- `PRICE_ARGS_USED_BY_TOOL` lists `underlyingPriceCents` as genuinely read for both option tools (`input-schema-fallbacks.ts:270-281`), but handlers ignore it — a stale allowlist entry.

## How to fix

- Remove option entries from the allowlist and regenerate the JSON schema.

## Evidence

- Source-verified: `advanced-systems.ts:673-930`; `input-schema-fallbacks.ts:270-281`; committed artifact mechanic scenario.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
