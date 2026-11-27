# Stage 4 — Base prices

FIXED for live runs: catalog-sourced; fallback literals remain untagged..

## What works

- `createMarketState(basePricesCents, provenance)` overrides `DEFAULT_PRICE_PROFILES` and records a provenance row per crop (`markets.ts:376-416`). Live `scenario.ts` builds `marketBasePrices` from `catalog.crops.crops[].base_price` and `sourceId: catalog:<id>#provenance.economics` (`scenario.ts:446-464,557`).
- Example: corn catalog base 460c vs `BASE_PRICES_CENTS.corn` fallback 500c (`catalog/data/crops/corn.json`, `markets.ts:194-200`).

## What is broken or missing for an AI agent

- `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` are still hard-coded fallbacks used by no-arg `createMarketState()` paths (e.g. `marketing-plan.ts:67`, many `state.market ?? createMarketState()` guards).
- The fallback provenance is a self-citation `code-literal:markets.ts#BASE_PRICES_CENTS` with `confidence: "low"` (`markets.ts:358-366`), not a register row.

## How to fix

- Tag the fallback literals in both registers or remove them in favour of catalog-only opening state.

## Evidence

- Source-verified: `markets.ts:194-200,247-356,358-366,376-416`; `scenario.ts:446-464,557`; `catalog/data/crops/corn.json`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
