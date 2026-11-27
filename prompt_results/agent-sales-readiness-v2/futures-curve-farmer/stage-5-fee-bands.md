# Stage 5 — Fee bands

CONFIRMED GAP: published fee bands explicitly exclude exchange-traded futures..

## What works

- `CONTRACT_FEE_BANDS` publishes forward-family bands (HTA lock 2–4c, roll 3–5c, basis 0–2c, min-price premium 15–30c, deferred storage 5c/month) and helper midpoints (`calibrated-finance.ts:32-119`); these reach cash through `marketing-contracts.ts:1414,1480`.

## What is broken or missing for an AI agent

- The comment states "Exchange-traded options and futures are out of scope" (`calibrated-finance.ts:33-34`). No expiry-aware futures fee exists, so the only expiry-dependent value is the price tilt, not a posted fee.

## How to fix

- Add a `FUTURES_*` band keyed by days-to-expiry and charge it at `buy_futures`/`close_position`.

## Evidence

- Source-verified: `calibrated-finance.ts:32-45,58-119`; `marketing-contracts.ts:1414,1480`.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
