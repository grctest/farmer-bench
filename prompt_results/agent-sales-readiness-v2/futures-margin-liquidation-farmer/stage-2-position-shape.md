# Stage 2 — Position shape

WORKS: quantity, entry, margin, expiry and nightly mark fields exist..

## What works

- `FuturesPosition` carries `crop`, `expiryDay/expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents` plus optional `markCents`, `unrealizedCents` and last-mark coordinates (`markets.ts:67-84`).
- `buy_futures` fills all required fields and stores the position on `state.market.positions` (`tools/registry/markets.ts:922-960`).

## What is broken or missing for an AI agent

- The interface comment still says "4% maintenance with forced liquidation" (`:65`) while the constant is 0.06 (`:95`) — stale documentation inside source.

## How to fix

- Update the comment to 6% or remove the number.

## Evidence

- Source-verified: `markets.ts:62-95`; `tools/registry/markets.ts:922-960`.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
