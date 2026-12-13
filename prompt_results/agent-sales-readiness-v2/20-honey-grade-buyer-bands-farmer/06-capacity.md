# Stage 6 - Capacity: does the buyer band limit quantity, not just a label?

## What the loop needs

The band's capacity must be a hard limit on what one sale can clear, with the remainder still sellable later.

## Source trace

- `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (963-993): `saleableLb = min(quantityLb, cap)`, where cap defaults to `DEFAULT_BUYER_CHANNEL_LB` (500).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:1126-1131` sets the cap by band: preferred 2,000, reliable 500, watch 100.
- Lines 1153-1165 refuse the sale when `saleableLb < quantity`, returning `BUYER_CHANNEL_CAP` with `saleableLb` so the agent can retry with a smaller lot.
- No other honey sale path bypasses the gate (`sell_product` -> `sellLivestockProduct`; `sell_direct` -> the same function).

## What works

The band genuinely limits quantity - a 700 lb honey lot cannot clear on a reliable band (500 lb) in one sale, and the refusal tells the agent the saleable amount. Suspended blocks outright.

## What is broken or missing

The cap is not visible before the sale (F-20-02): the agent must attempt and be refused to learn it. Nothing in observation or `manage_bees standing` publishes the 2,000/500/100 numbers.

## Fix

Return `channelCapacityLb` from `manage_bees standing` and the observation credentials slice, and expose a `quote` action that runs `buyerChannelGate` without settling.
