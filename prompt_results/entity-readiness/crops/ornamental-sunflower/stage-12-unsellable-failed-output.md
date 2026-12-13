# Stage 12 — Unsellable and failed output

**Stage question:** Are downgraded, ruined or rejected stem lots handled through a defined fallback, and never converted to cash or sold twice?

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
| Cull-only inventory refuses florist settlement | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`QUALITY_REFUSED`) | source-verified | confirmed |
| Cull discount defined | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | source-verified | confirmed |
| Contract fallback factor | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | source-verified | confirmed |
| Paid disposal | `flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| No double sale | quantity checks and lot depletion in sale paths | source-verified | confirmed |
| Hail-destroyed stand fails | `crop-kill-gates` hail kill → stand failed | source-verified | confirmed |
| Warm cooler downgrades | Night decay | source-verified | confirmed |
| Pollination-failed crop handled without phantom inventory | bunch count = harvested yield from actual stand, so low pollination means fewer bunches, not fake ones | source-verified | confirmed |

## Trace

Bad conditions lower cumulative quality → lower grade → lower quote or cull → cull sale or disposal. Rejected lots never settle at premium.
