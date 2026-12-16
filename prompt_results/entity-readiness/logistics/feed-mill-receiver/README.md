# feed-mill receiving destination (feed_mill) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The feed_mill receiving key, its own band and distance, canonical destination mapping, the SLOT_FULL booking gate and the settlement ticket are live; the remaining-capacity read omits rival occupancy and the feed mill cannot be ranked in the elevator matrix. |
| Economic viability | Not established: the 6,000 bu/day band is a low-confidence provisional estimate, and no fixed-seed hauling season was run. |

One logistics entity: the `feed_mill` receiving destination. Other buyers are in scope only where ranking depends on them. 5 prompt stages, one document each. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 1, Medium 2.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Catalog identity](01-catalog-identity.md) | Fully functional |
| 2 | [Canonical destination](02-canonical-destination.md) | Fully functional |
| 3 | [Free capacity](03-free-capacity.md) | Partially functional |
| 4 | [Ranking](04-ranking.md) | Partially functional |
| 5 | [Settlement](05-settlement.md) | Fully functional |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


