# Stage 8 — Settlement and evidence

NO FORECAST-LED CASH; published lens is a spot-price proxy..

## What works

- Committed artifact: seed 3 `price-forecast-farmer` cash delta +15,453c, `pass: true` (no `proxy` flag).

## What is broken or missing for an AI agent

- That lens is `marketLens("price-forecast-farmer", "market.corn price", 530, 315, ["forecast-guided","unguided"])` plus `sell_spot` — no submission is created and no calibration is read (`lifecycle-drivers-environmental.ts:630-655,1069-1072`).
- Seed 1 scripted year is −20,105,289c and unprofitable; no forecast-led driver exists.

## How to fix

- Add a forecast-led counterfactual where the careful arm submits a price forecast and sells only when the band favours it; assert a signed cash delta.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1069-1072`; committed artifact lens row; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
