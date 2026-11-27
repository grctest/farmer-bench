# Stage 8 — Settlement and evidence

BALANCED CASH IS REAL; published lens is a spot-price proxy..

## What works

- Nightly call and liquidation post ledger entries with resynced cash (`market-system.ts:1000-1012`); committed artifact seed 3 `futures-margin-liquidation-farmer` cash delta +14,949c, `pass: true` (no proxy flag).
- Mechanic scenario `futures_options_settlement` seed 1 records ledgerBalanced true, 3,572c cash flow, profit −3c (`docs/reference/scripted-year-baseline.json`).

## What is broken or missing for an AI agent

- Lens is `marketLens(..., "market.corn price", 550, 300, ["margin-held","liquidated"])` with `sell_spot` steps — no futures position is opened or liquidated (`lifecycle-drivers-environmental.ts:630-655,1080-1086`).
- Seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add a margin-led counterfactual that opens a position in both arms, forces a call in one, and asserts balanced-cash invariants; flag proxy lanes.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1080-1086`; committed artifact lens and mechanic rows; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
