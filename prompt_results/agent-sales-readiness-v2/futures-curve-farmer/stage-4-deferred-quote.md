# Stage 4 — Deferred quote

WORKS: seasonal factor + bounded carry; convergence at expiry..

## What works

- `futuresQuoteCents` computes `spot × (expirySeason/currentSeason) × (1 + carry)` with `carry = 0.6bps/day` (`markets.ts:607-619`); `futuresMarkPriceCents` blends to spot with weight `min(1, remaining/120)` and returns spot when remaining ≤ 0 (`:642-655`).
- Probe confirms distinct quotes and convergence.

## What is broken or missing for an AI agent

- Carry is a price tilt only; it is not posted as cash and there is no basis convergence ledger entry, so a carry trade cannot realize a separate P&L leg.
- `CONTRACT_FEE_BANDS` has no futures band (stage 5).

## How to fix

- If carry trading is intended, add an explicit roll/basis cash leg with a published fee band.

## Evidence

- Source-verified: `markets.ts:607-655`.
- Runtime-probed: mark expiry-200 at day 1 = 441, at day 100 = 435; spot 462.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
