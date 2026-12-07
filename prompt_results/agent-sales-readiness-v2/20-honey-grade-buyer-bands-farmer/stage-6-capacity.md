# Stage 6 — Capacity

Question: confirm the buyer band limits the quantity the agent can sell, not just a displayed
label.

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Band caps | `registry-livestock-sales.ts:995-1000` | preferred 2000, reliable 500, watch 100 lb. | source-verified |
| Gate check | `registry-livestock-sales.ts:1004-1034` | Refuses when `saleableLb < quantity`, returning `saleableLb`, `band` and a reason. | source-verified |
| Suspended | `apiary-quality.ts:972-980` | `allowed: false`, zero saleable. | source-verified |
| Default cap | `apiary-quality.ts#DEFAULT_BUYER_CHANNEL_LB` (26) = 500 | Used only when no cap is passed. | source-verified |

## Trace

Capacity is a hard gate on the sale quantity, not a label: a 900 lb honey lot from a reliable-band buyer is refused with the saleable 500 lb figure, so the agent must split the sale or improve standing. See F20-3 for the divergence between the band caps and the published 500 lb default.

## Verdict: Functional
