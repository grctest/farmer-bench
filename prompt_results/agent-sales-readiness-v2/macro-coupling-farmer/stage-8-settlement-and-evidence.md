# Stage 8 — Settlement and evidence

COST IS REAL; published evidence is a spot-price proxy..

## What works

- Coupled input cost reaches `costCents` on a scheduled order and the ledger (`input-market.ts:748-856`); cash and NAV therefore move through normal settlement.
- Committed artifact: seed 3 `macro-coupling-farmer` cash delta +14,952c, `pass: true` (no `proxy` flag).

## What is broken or missing for an AI agent

- The lens is `marketLens("macro-coupling-farmer", "market.corn price", 540, 310, ...)` with `sell_spot` — it changes the spot price, not the beta path (`lifecycle-drivers-environmental.ts:630-655,1065-1068`).
- No macro-led driver exists; seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add a beta-led counterfactual varying corn close and asserting an opposite-signed input cost/NAV delta; flag spot-price lanes as proxies.

## Evidence

- Source-verified: `input-market.ts:748-856`; `lifecycle-drivers-environmental.ts:630-655,1065-1068`; committed artifact lens row; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
