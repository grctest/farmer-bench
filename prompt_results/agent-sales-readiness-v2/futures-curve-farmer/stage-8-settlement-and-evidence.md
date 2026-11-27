# Stage 8 — Settlement and evidence

CURVE IS REAL; published lens is a spot-price proxy..

## What works

- Committed artifact: seed 3 `futures-curve-farmer` cash delta +14,950c, `pass: true` (no `proxy` flag).
- Mechanic `futures_options_settlement` seed 1 shows ledgerBalanced true with 3,572c cash flow.

## What is broken or missing for an AI agent

- Lens is `marketLens("futures-curve-farmer","market.corn price",545,305,["contango","backwardation"])` with `sell_spot` steps — no expiry is chosen, no curve is read (`lifecycle-drivers-environmental.ts:630-655,1087-1090`).
- Seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add a curve-led counterfactual entering near vs deferred contracts and asserting a signed cash delta at close/expiry; flag proxy lanes.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1087-1090`; committed artifact lens row; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
