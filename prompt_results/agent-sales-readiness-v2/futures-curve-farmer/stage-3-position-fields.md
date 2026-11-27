# Stage 3 — Position fields

WORKS: expiry is stored and read by settlement and marks..

## What works

- `FuturesPosition.expiryDay/expiryYearIndex` are persisted (`markets.ts:67-84`) and consumed by `futuresMarkPriceCents` (`:626-655`), `settleExpiredFutures` (`market-system.ts:1450-1537`) and `close_position` (`tools/registry/markets.ts:1003-1008`).
- Contracts of the same crop with different expiries are distinguishable by id/expiry in the position list.

## What is broken or missing for an AI agent

- `enforceFuturesMaintenance` ignores expiry and marks against spot (`market-system.ts:988-990`), so one of four consumers does not distinguish contracts by expiry.

## How to fix

- Use the expiry-aware mark in enforcement (shared with the margin-liquidation lens).

## Evidence

- Source-verified: `markets.ts:67-84,626-655`; `market-system.ts:1450-1537,988-990`; `tools/registry/markets.ts:1003-1008`.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
