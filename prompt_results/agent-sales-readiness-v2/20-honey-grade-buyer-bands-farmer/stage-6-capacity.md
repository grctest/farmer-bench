# Stage 6 — Capacity

The band-derived capacity is a real constraint, but it binds by rejecting the whole sale rather than partially filling, and the limits are invisible to the agent before the call.

## What works

- The sale handler derives an authoritative band from state and persisted hives (the worse wins, `registry-livestock-sales.ts:600-629`), then sets `channelCapacityLb = preferred ? 2000 : reliable ? 500 : 100` (`:635-640`).
- `buyerChannelGate({ band, quantityLb, channelCapacityLb, premiumPct })` (`apiary-quality.ts:813-840`) computes `saleableLb = Math.min(quantity, cap)` and returns `BUYER_OK` or `BUYER_CHANNEL_CAP` (`:826-831`). Suspended band returns `allowed: false` with zero saleable pounds (`:817-824`).
- Because the cap comes from the engine-derived band, a caller cannot raise it by passing `channelCapLb` (the sale never reads such an argument). [[lat.md/marketing-channels#Direct channels]]

## What is broken or missing for an AI agent

- When `honeyGate.saleableLb < quantity`, the handler returns an error (`registry-livestock-sales.ts:660-668`) instead of selling the allowed portion. The gate's `saleableLb` is therefore advisory for the caller — the agent must guess the cap and retry with a smaller quantity.
- The 2000/500/100 values are handler literals with no observation, tool description or `get_apiary_quality` field, so first-time agents will fail a sale blindly.
- A suspended band blocks all honey sales regardless of lot grade; there is no appeal or remediation tool within the season.

## How to fix

Sell `Math.min(quantity, saleableLb)` and report the unsold remainder, or return a `partial` status with the cap in `data`; publish `channelCapacityLb` in `get_apiary_quality` with an enabling tool.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:600-668`; `engine/apiary-quality.ts:813-840`; `engine/observe-views.ts:1450-1468` (band but no capacity).
- Probe unavailable (F-08). [[lat.md/enterprise-economics#Chains and sale paths]]
