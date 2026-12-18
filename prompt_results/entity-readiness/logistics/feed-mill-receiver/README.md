# feed-mill receiving destination (`feed_mill`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Verdict |
|---|---|
| Technical support | The receiving key, its own band and distance, canonical destination mapping, the `SLOT_FULL` booking gate, ranking and the settlement ticket are live and reachable. Two seams are incomplete: the free-capacity read omits NPC/rival occupancy, and the feed mill has no market-channel row so the elevator matrix cannot rank it. |
| Economic viability | **Not established.** The 6,000 bu/day band is a low-confidence provisional estimate (`estimate`/`low`, no provisional-register row, no calibration band), and no fixed-seed hauling season was re-probed. A source-only audit cannot claim runtime profitability. |

## Persona and evidence boundary

- **Fixed seed:** 3 (the published profitable reference seed; recorded for comparability only, not used to claim runtime success).
- **Ruleset:** `realism_v1` (standard).
- **Opening scenario:** the default opening farm from run creation (`createSession` / standard ruleset); no special feed-mill enterprise is preconfigured.
- **Horizon:** 365 crop days / 4 phases per day / 1,460 ticks.
- **Runtime behaviour: not re-probed.** No dispatcher probe, no `bun test`, no check chain and no live model provider were run. Every claim below is **source-verified** (current `src/`), **committed-artifact** (catalog JSON) or **historical** (prior audit / prompt note). No claim is **runtime-probed**.

One logistics entity is audited: the `feed_mill` receiving destination. Other buyers appear only where ranking depends on them. Five prompt stages, one document each.

Findings: **Critical 0, High 0, Medium 2, Low 1** — all three still open and reproduced from current source.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Catalog identity](01-catalog-identity.md) | Fully functional (source-verified) |
| 2 | [Canonical destination](02-canonical-destination.md) | Fully functional (source-verified) |
| 3 | [Free capacity](03-free-capacity.md) | Partially functional (source-verified) |
| 4 | [Ranking](04-ranking.md) | Partially functional (source-verified) |
| 5 | [Settlement](05-settlement.md) | Fully functional (source-verified) |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes, paired regression scenarios and a "resolved since prior audit" section.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.
