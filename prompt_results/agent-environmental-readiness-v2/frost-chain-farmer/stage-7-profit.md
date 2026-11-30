# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must reward correct frost chaining and punish missed arming.

## What works

- A paired counterfactual is published: `frost-chain-farmer` seed 3, metric `nav`, delta **1,680,000**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]
- NEW [source-verified]: `arm_disaster_campaign(eventId:'frost')` publicly stages a catalog frost event on a future day (`tools/registry/events.ts:228-262`).

## What is broken or missing

- **C-07 (High):** `cropLens('frost-chain-farmer','growing crops yield',160,55,['frost-free','frosted'])` (`lifecycle-drivers-environmental.ts:770-773`) prices an injected 160 vs 55 bu/ac; seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]
- **C-01 (Critical):** no frost inside the growing window on the audit seed, so no real reward/punishment for chaining. [runtime-probed]

## How to fix

Real armed-vs-unarmed driver with a cold-night injection, NAV band and profitable seed.

## Previously reported — now resolved / partial

Frost survival persisted and not overwritten by weaker guards (`water-operations.ts:333-343`) [S]; harvest override risk priced (`crop-completion.ts:2116-2168`) [S]; planting gate applies structural buffer (`registry-work-order-planting.ts:1181-1182`) [S]; three bounded structure buffers [S]; NEW public catalog-event arming provides reachability/perception [S].

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:770-773` still uses `cropLens('frost-chain-farmer', ..., 160, 55, ['frost-free','frosted'])`, injecting yield rather than pricing arming (F2), and no frost occurs on the audit seed (F1). No profitable reference seed is published.
