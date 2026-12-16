# Stage 6 — Sale call

Question: call `sellLivestock` through the dispatcher; confirm the engine-derived quote is authoritative
and a caller-supplied price is rejected.

## What works

- **source-verified** The live-head sale is exposed through the livestock tools (`manage_livestock action:sell` and the sale handler in `registry-livestock.ts#sellLivestock`), registered in the livestock tool grid.
- **source-verified** `priceCentsPerHead`, `priceCentsPerKg`, `commissionBps` and `shrinkPct` from the caller are collected and echoed as `ignoredArgs`, never used for settlement (`registry-livestock.ts:2727-2750`, `:2815-2825`).
- **source-verified** The settled price is the engine cull curve × procedure × welfare multiplier (`:2765-2790`), and `priceSource: 'cull-value-default'` is reported.
- **source-verified** A caller `cullClass`/`monthsLate` can only worsen the state-derived class, and rejected values are reported (`:2745-2780`).

## What is missing for an agent

- **source-verified** There is no counterparty in this path: the sale is against the `livestock_buyer` standing key only, so there is no buyer choice or negotiation.
- **source-verified** The result exposes the price and fee band, but not a per-line settlement breakdown (unlike the processor path's `appliedFees`).

Fix: return the settlement breakdown (gross, commission, transport, net) in the result.
