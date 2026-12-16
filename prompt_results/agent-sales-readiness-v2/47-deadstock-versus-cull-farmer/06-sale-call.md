# Stage 6 — Sale call

Question: call `sellLivestock` through the dispatcher; confirm the engine-derived quote is
authoritative and a caller-supplied price is rejected.

## What works

- **source-verified** `sellLivestock` is exposed through the livestock tools (`manage_livestock action:sell`), and the engine cull quote settles the sale.
- **source-verified** Caller `priceCentsPerHead`, `priceCentsPerKg`, `commissionBps` and `shrinkPct` are collected and echoed as `ignoredArgs`; they never enter the settlement (`registry-livestock.ts:2727-2750`, `:2815-2825`).
- **source-verified** The result reports `priceSource: 'cull-value-default'`, the commission bps applied, and rejected cull arguments.

## What is missing for an agent

- **source-verified** The result does not include a line-item settlement breakdown (gross, commission, transport, net); only the per-head price and commission bps.
- **source-verified** There is no counterparty choice; the buyer key is `livestock_buyer`.

Fix: return the settlement breakdown and let the agent see the transport/commission legs explicitly.
