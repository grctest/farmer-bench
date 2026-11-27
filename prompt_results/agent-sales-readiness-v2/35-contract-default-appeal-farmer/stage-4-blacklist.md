# Stage 4 — Blacklist

The agent expects `buyerDefaultKey` to create a marker that removes the buyer from future offers. **Ready:** the marker is written on default, read at deferred payment time, and the blacklist genuinely gates `signForwardContract` with an `appealTool` hint.

## What works

- `buyerDefaultKey` (`src/farmbench/engine/marketing-contracts.ts:104-106`) is written into `programsState.applications` on a shortfall default (`:1173-1177`) and read when a deferred payment comes due (`:737-739`).
- The shortfall default also adds the buyer to `marketSalePaths.blacklistedBuyers` (`:1153-1157`); the buyer-default collection path does the same (`:842-846`).
- `signForwardContract` refuses a blacklisted buyer with `BUYER_BLACKLISTED` and `appealTool:'appeal_contract_default'` (`marketing-contracts.ts:432-444`), and `get_market_standing` exposes the blacklist (`src/farmbench/tools/registry/market-channels.ts:232-234`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- `clearBuyerDefaultMarkers` (`marketing-contracts.ts:254-266`) is correct but only runs on a granted appeal (`market-channels.ts:153-161`); a denied appeal preserves the marker, which is the intended gate.
- The marker is written on the **shortfall/seller-default** path, while the haircut applies on the **deferred-payment/buyer-default** path; the two are coupled by contract id but not by a shared "force default" tool, so an agent must sign a `deferred_pay` contract and create a shortfall to reach the full cascade.

## How to fix

1. Add a documented `force_default` scenario or tool path that writes the marker and blacklist atomically for a `deferred_pay` contract, so the persona's "force a default" step is explicit.
2. Add a seeded test asserting `get_programs` shows the marker and `signForwardContract` returns `BUYER_BLACKLISTED` afterward.

## Evidence

Source-verified: `marketing-contracts.ts:104-106,432-444,737-739,842-846,1153-1157,1173-1177,254-266`; `market-channels.ts:153-161,232-234`. Fixed-seed probe unavailable (F-06). [[lat.md/compliance-trade#Chain audit and verification]]
