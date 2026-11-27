# Stage 6 — Capacity

Check: Confirm the buyer band limits the quantity the agent can sell, not just a displayed label.

## What works

Yes: `buyerChannelGate` computes `saleableLb = min(quantityLb, channelCapacityLb)` with preferred 2000 / reliable 500 / watch 100 lb chosen in `registry-livestock-sales.ts:868-873`; over-capacity returns `BUYER_CHANNEL_CAP` and no state mutation (`:895-907`). [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

Capacity is all-or-nothing, so a 600 lb sale to a reliable buyer posts zero cash rather than 500 lb. An agent reading `saleableLb` in the refusal still has to issue a second correctly sized call.

## How to fix

Add partial-fill settlement and echo the current band's capacity and remaining room in observation.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
