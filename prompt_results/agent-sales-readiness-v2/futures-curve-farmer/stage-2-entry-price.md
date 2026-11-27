# Stage 2 — Entry price

FIXED: entry is expiry-dependent, not spot..

## What works

- `buy_futures` computes `entryPrice = futuresQuoteCents(market, crop, validQuoteDay, currentDay, currentYear, expiryYear)` and rejects a non-positive quote (`tools/registry/markets.ts:868-884`).
- `futuresQuoteCents` uses the expiry seasonal factor / current seasonal factor and `1 + 0.6bps × daysToExpiry`, floored at 1c and bushel-gated (`markets.ts:578-620`).

## What is broken or missing for an AI agent

- `deliveryDay` defaults to the current day, so an agent that omits it gets a near contract at spot-like pricing; the term structure is opt-in.
- No carry/fee is charged at entry beyond margin, so a carry trade has no explicit cost leg.

## How to fix

- Default to a published deferred contract or require `deliveryDay` explicitly for hedging; add a fee if carry economics are intended.

## Evidence

- Source-verified: `tools/registry/markets.ts:868-884`; `markets.ts:578-620`.
- Runtime-probed: q30 463 vs q200 441 from spot 462.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
