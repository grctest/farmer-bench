# Stage 4 — Terms effect

v1's "terms are cosmetic" claim is no longer accurate: `reputationTermsMultiplier` now changes the price an elevator actually pays and the shortfall penalty on forward contracts. It still does not touch the forward premium, min-price fee, payment day or capacity, and no tool previews it before signing a contract.

## What works

- `reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:67-69`) is consumed by `applyReputationTermsToSettlement` (`engine/elevator.ts:1015-1029`), which is applied to the elevator price at `tools/registry/logistics.ts:1099-1102` and reported in the tool result at `:1302`. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- `counterpartyReputationMultipliers` (`reputation.ts:103-113`) supplies `terms` to forward settlement (`marketing-contracts.ts:936-940`), and shortfall pricing uses the same score (`marketing-contracts.ts:1131-1141`).
- Fee bands are published pre-contract in observation (`observe-views.ts:701-706`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- The multiplier never touches `FORWARD_PREMIUM_BPS`, `MIN_PRICE_FEE_BPS`, payment day or capacity; better reputation buys better terms only via a small elevator price adjustment and shortfall penalty. (F-05)
- Neither `sign_marketing_contract` nor `get_contract_offers` previews a `termsMultiplier`; the observation publishes generic fee bands, not the buyer-specific multiplier that will be applied. (F-05)
- The reputation figure used for terms at the elevator is an average of two tracks (`logistics.ts:892-901`), so an agent cannot derive the quoted terms from the score shown in `buyerStanding`. (F-04)

## How to fix

1. Surface `termsMultiplier`, expected elevator price adjustment and expected shortfall penalty in `get_contract_offers` and the `buyerStanding` observation slice.
2. Extend the multiplier to a second real term (e.g. min-price fee) with a bounded formula and a cash-difference test.
3. Use the same canonical score for the multiplier as the one shown to the agent.

## Evidence

`reputation.ts:67-69,103-113`; `elevator.ts:1015-1029`; `logistics.ts:892-901,1099-1102,1302`; `marketing-contracts.ts:936-940,1131-1141`; `observe-views.ts:701-706`. Probe unavailable (EIO).
