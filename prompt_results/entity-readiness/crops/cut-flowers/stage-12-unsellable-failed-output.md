# Stage 12 — Unsellable and failed output

**Stage question:** Are downgraded, ruined or rejected bunch lots handled through a defined fallback and never converted into cash or sold twice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Cull-only inventory refuses florist settlement | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`QUALITY_REFUSED`, `enablingTool: 'sell_direct'`) | source-verified | confirmed |
| Cull grade has a defined discount | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (`cull`) | source-verified | confirmed |
| Contract fallback factor exists | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | source-verified | confirmed |
| Contract settlement mode | `#contractSettlementMode` | source-verified | confirmed |
| Paid disposal path | `flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified | confirmed |
| Refused fruit/flower lots clear through disposal | `flower-enterprise.ts#disposeFlowerLot` gates by grade/quantity | source-verified | confirmed |
| Invariants guard state | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| A lot cannot be sold twice | sale paths decrement/deplete lots; quantity checks | source-verified | confirmed |
| Hail-destroyed stand fails | stand `failed` from hail kill gates | source-verified | confirmed |
| Warm cooler downgrades instead of minting | decay lowers grade; cull at the end | source-verified | confirmed |
| Failed establishment refunds/rolls back cut order | cooling queue keeps stand; other rejects throw before mint | source-verified | confirmed |

## Trace

Bad weather/heat/poor pollination lower `cumulativeQuality` → lower grade → lower quote or cull → cull sells through `sell_direct` at a discount or is disposed at a cost. A rejected lot never becomes cash at premium, and quantity checks prevent double sale.

## Gaps

- Rain damage is not part of the downgrade path (CF-03), so one intended failure mode is missing rather than mispriced.
- No runtime probe.
