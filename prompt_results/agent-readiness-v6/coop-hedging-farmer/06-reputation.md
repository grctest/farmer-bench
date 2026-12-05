# 21.6 Reputation and collections — earned standing prices later sales
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Link | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|
| Multipliers | `reputationPriceMultiplier:109`, `reputationTermsMultiplier:115` (reputation.ts); inverse terms :128 | source-verified | ✓ |
| Sale credit | `recordSaleReputation:256`; live callers: `recordBuyerSale` (buyer-standing.ts:158) used by negotiated sale (advanced-systems:662), forward settlement (marketing-contracts:1361), market system elevator (:1660); contractor path finance.ts:261 | source-verified | Effective ✓ |
| Default debit | `recordDefaultReputation:266`; callers marketing-contracts:967 (buyer haircut), :1314, credit.ts:545 | source-verified | ✓ |
| Price effect | spot quote chain uses multiplier (market-sale-paths.ts:543 in `qualityAdjustedPriceCents` family; elevator.ts:1352 terms multiplier; buyer-standing.ts:131-134 combined regulator fold) | source-verified | ✓ not readout-only |
| Collections | `settleDueCollections:315` called marketing-contracts:970 after haircut path (:865-869 comment: recovery at published rate, 0 default) | source-verified | ✓ scheduled, honest zero-recovery |
| Readout/appeal | `get_reputation` community.ts:406; blacklist notice w/ appeal tool (observe-alerts.ts:2856); `regulatorStandingView:461` (reputation.ts) in observation (observe-views:4108) | source-verified | Observable/recoverable ✓ |

Reputation is not a NAV asset bucket found in scoring grep (coop equity is, reputation operates through price/terms) — consistent with prompt intent. **Verdict: Pass.**
