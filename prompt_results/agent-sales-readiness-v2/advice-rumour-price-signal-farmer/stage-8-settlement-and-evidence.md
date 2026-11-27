# Stage 8 — Settlement and evidence

ADVICE SALE IS REAL; published lens is a spot-price proxy..

## What works

- A fresh signal shifts payable cash inside a 1% cap and writes the signal id into the ledger memo, so the advice advantage is observable in the journal (`markets-tool-sell-spot.ts:148-155,558-575`).
- Committed artifact: seed 3 `advice-rumour-price-signal-farmer` cash delta +16,452c, `pass: true` (no `proxy` flag).

## What is broken or missing for an AI agent

- The lens is `marketLens("advice-rumour-price-signal-farmer","market.corn price",525,310,["verified-signal","rumour"])` with spot sale steps — no advice request, no nightly delivery, no `signalRef` (`lifecycle-drivers-environmental.ts:630-655,1073-1079`).
- Seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add an advice-led paired counterfactual that requests advice, advances night, and sells with a delivered `signalRef`; flag spot-price lanes proxy.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1073-1079`; committed artifact lens row; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
