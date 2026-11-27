# Stage 4 — Mark-to-market

WORKS with a caveat: nightly marks use deferred convergence, enforcement does not..

## What works

- `markFuturesToMarket` computes `futuresMarkPriceCents` from the stored expiry, stores mark and unrealized P&L each Night (`market-system.ts:1412-1443`), and is called in the night block (`:327`).
- `futuresMarkPriceCents` blends the deferred quote toward spot and converges exactly at expiry (`markets.ts:626-655`).

## What is broken or missing for an AI agent

- Marks are state postings only; no cash moves until close/expiry/liquidation (documented at `market-system.ts:1406-1410`), so daily P&L is not in cash.
- `enforceFuturesMaintenance` recomputes `unrealized` from `marketPrice(...)` spot (`:988-994`) rather than the persisted `markCents`/`unrealizedCents`, so the call threshold can disagree with the displayed mark.

## How to fix

- Use `position.markCents`/`unrealizedCents` from the preceding mark step in maintenance, or recompute with `futuresMarkPriceCents`.

## Evidence

- Source-verified: `market-system.ts:327,1412-1443,980-1033`; `markets.ts:626-655`.
- Runtime-probed: same position mark at day 1 = 441, day 100 = 435 from entry 463 (deferred convergence), while spot was 462.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
