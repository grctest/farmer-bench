# Stage 2 — Source table

WORKS: eight sources with real accuracy, bias, lag, cost and conflict flag..

## What works

- `PUBLISHED_ADVICE_SOURCES` spans accuracy 0.55–0.9, bias 0.01–0.2, lag 0–3 days, costs 0–50,000c and `sellsRecommendation` flags (`info-network.ts:53-134`).
- `adviceBiasScore` caps `accuracy - bias` to [0,1]; `adviceConflictDiscount` discounts input sellers to 0.9; `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` keeps bands coarse (`info-network.ts:276,357+`).

## What is broken or missing for an AI agent

- Values are explicitly provisional/unverified in code comments (`info-network.ts:46-52`); no calibration band ties published accuracy to realized hit rate.

## How to fix

- Add a calibration band for advice accuracy/bias and tag the table in the provisional register.

## Evidence

- Source-verified: `info-network.ts:46-52,53-134,276,357+`; `lat.md/information-programs.md:13-15`.
- Runtime-probed: `adviceObservation("market_analyst",500,0,1)` → accuracy 0.6, bias 0.1, value 550, errorBand 412.5.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
