# 5. Reputation — Fully functional (source-verified; runtime not re-probed)

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_market_standing `*` | market-channels:379 | buyer standing read | read | recordSaleReputation on sales | reputation scores per counterparty | score/band | none | engine/reputation.ts#getReputationScore:158 #recordSaleReputation:256; engine/buyer-standing.ts#getBuyerStanding:100 | source-verified | pass |
| get_reputation `*` | community:406 | reputation read (neighbour/elevator keys) | read | sales/defaults | same store | score | none | tools/registry/community.ts:406 | source-verified | pass |
| settlement effect | settle_elevator/sell_spot/sell_direct/specialty | getBuyerStanding blends reputation+deliveryStanding average (buyer-standing:115-118), regulator factor:119; priceMultiplier/termsMultiplier:130-135; settle applies applyReputationTermsToSettlement (elevator:1343) after settledLotPrice with counterpartyScore (logistics:1738,1742) | price changes | Night miss updates deliveryStanding (stage6) | counterpartyStanding | standing in sale data | cash reflects reputation-priced settlement | engine/buyer-standing.ts#getBuyerStanding:100; engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE:96 | source-verified | pass |

V30-01 FIXED: market outlets settle through state-derived accessor — grep-verified in logistics:1510, sell-spot:297, market-channels:872, markets:1190, specialty via settledLotPrice. Caller cannot supply score/multiplier (buyer-standing.ts:6-7 doc + handlers read state only). Missed window changes later price via blended score, not notice-only (stage 6).
