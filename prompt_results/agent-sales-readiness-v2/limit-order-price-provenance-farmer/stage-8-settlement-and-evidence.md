# Stage 8 — Settlement and evidence

FILL ENGINE LIVE; published lens is a spot-price proxy..

## What works

- Committed artifact seed 3 `limit-order-price-provenance-farmer` cash delta +16,949c, `pass: true` (no `proxy` flag); mechanic scenario `limit_order_fill` seed 1 shows `ledgerBalanced:true` with `cashEffectCents:0` for the placement-only step.
- A fill does post real cash through `sellSpotLot` when the close crosses the limit.

## What is broken or missing for an AI agent

- The lens is `marketLens("limit-order-price-provenance-farmer","market.corn price",530,300,["provenance-checked","unverified-limit"])` with `sell_spot` steps — no `place_limit_order`, no resting fill, no provenance read (`lifecycle-drivers-environmental.ts:630-655,1095-1101`).
- Seed 1 scripted year is −20,105,289c and unprofitable.

## How to fix

- Add a limit-led counterfactual placing the order in both arms and advancing nights until fill/expiry; assert cash delta and flag proxy lanes.

## Evidence

- Source-verified: `lifecycle-drivers-environmental.ts:630-655,1095-1101`; committed artifact lens and mechanic rows; `README.md:3-5`.
- Source-verified: Runtime-probe limitation: see verification.md.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
