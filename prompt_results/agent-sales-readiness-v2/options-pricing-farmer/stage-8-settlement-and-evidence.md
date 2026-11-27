# Stage 8 — Settlement and evidence

PREMIUM/MARGIN CASH IS REAL; published lens is a spot-price proxy..

## What works

- Premium, margin and exercise post ledger entries with resynced cash; committed artifact seed 3 `options-pricing-farmer` cash delta +15,950c, `pass: true` (no `proxy` flag).

## What is broken or missing for an AI agent

- Lens is `marketLens("options-pricing-farmer","market.corn price",535,305,["option-exercised","option-expired"])` with `sell_spot` steps — no option is opened or settled in either arm (`lifecycle-drivers-environmental.ts:630-655,1091-1094`).
- Seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add an option-led counterfactual opening the same contract in both arms and exercising only when intrinsic is positive; flag proxy lanes.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1091-1094`; committed artifact lens row; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
