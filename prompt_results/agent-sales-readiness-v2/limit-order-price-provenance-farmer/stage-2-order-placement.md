# Stage 2 — Order placement

WORKS as designed: intent only, no cash at placement..

## What works

- The handler validates bushel-only crop/lot, stores a `limit_order` scheduled item with `amountCents = priceCents`, due day and optional lot/product/quantity, and returns `status:"resting", fillSimulated:false, fillsAt:"night_close", cashEffectCents:0` (`tools/registry/markets.ts:308-354`).

## What is broken or missing for an AI agent

- `priceCents` is caller-supplied; it is a threshold, not an execution price, but the schema does not say so.
- `expiresDay` defaults to the current day (`markets.ts registry:335`), so an omitted expiry produces an immediately-due order rather than a durable resting order.

## How to fix

- Rename the field to `limitCents` in documentation and default expiry to a published horizon (e.g. +7 days).

## Evidence

- Source-verified: `tools/registry/markets.ts:308-354`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
