# Stage 5 — Provenance registers

CONFIRMED GAP: neither register backs the market base-price literals..

## What works

- `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` exist and are validated by `assertProvisionalCoverage`/`assertSourceRegister` (`catalog/provisional.ts:47-53`; `catalog/source-register.ts:34-40`; `lat.md/catalog-domains.md:17-19`).

## What is broken or missing for an AI agent

- Recursive search finds no row keyed by `BASE_PRICES_CENTS`, `base-price`, `code-literal:markets` or market base prices in either register. The catalog crop `provenance.economics` is `estimate`/`low`, so live base prices are sourced but not externally verified.
- `marketPriceProvenance` silently falls back to the self-citation for any crop without an explicit row (`markets.ts:422-430`).

## How to fix

- Add provisional/source rows for the fallback base-price constants and require a non-self source for any `confidence: high` claim.

## Evidence

- Source-verified: `catalog/provisional.ts:47-53`, `catalog/source-register.ts:34-40`, recursive register search; `markets.ts:358-366,422-430`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
