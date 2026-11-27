# Stage 3 — Initial margin

WORKS: 8% of notional is debited from cash at open..

## What works

- `buy_futures` derives `notional = qty × entryPrice`, `marginCents = max(1, round(notional × 0.08))`, refuses when cash is short, and posts `margin debit / cash credit` then resyncs `finance.cashCents` via `accountBalanceCents` (`tools/registry/markets.ts:885-960`).
- Entry price is the engine term-structure quote, not a caller price (`markets.ts:870-877`).

## What is broken or missing for an AI agent

- `entryPriceCents` is engine-derived, but the tool accepts caller `deliveryDay` as the expiry; a caller can choose the contract, which is legitimate, but no fee is charged for the position beyond margin.

## How to fix

- Document that deliveryDay selects a contract but cannot set its price; add an explicit exchange fee if the lens expects one.

## Evidence

- Source-verified: `tools/registry/markets.ts:885-960`; `engine/markets.ts:870-877`.
- Runtime-probed: `futuresQuoteCents` for day 30 = 463c, day 200 = 441c from a seed-1 evening close of 462c.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
