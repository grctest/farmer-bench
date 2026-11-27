# Stage 1 — Orientation

WORKS: limit tool and base-price provenance are exposed before sale..

## What works

- `place_limit_order` is registered (`tools/registry/markets.ts:299-357`) with a description that states no intraday path, Night-close evaluation and no cash at placement.
- `get_observation` can surface base prices with `sourceId`/`sourceLabel`/`confidence` via `marketPriceProvenance` (`markets.ts:422-430`); `input-schema-fallbacks.ts:273` makes `place_limit_order.priceCents` expressible.

## What is broken or missing for an AI agent

- No tool exposes a resting-order list with limit, due day and crossing quote; the agent must remember what it placed.
- No stop-order tool or field exists (recursive search for stop_order/stopOrder/stopLoss returned nothing).

## How to fix

- Add a `get_open_orders` read tool and either implement stop orders or remove "stop" from the lens vocabulary.

## Evidence

- Source-verified: `tools/registry/markets.ts:299-357`; `markets.ts:422-430`; `input-schema-fallbacks.ts:269-281`; recursive stop search.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
