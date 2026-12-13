# Gate 4 — Propagating

Alerts and projections name all affected entities reached by the real coupling path. Evidence class: **source-verified**.

| Alert family | Affected ids named | Evidence |
|---|---|---|
| Zone/pen critical wake alerts | zone / pen ids, withdrawal holds | `realism/zone-observation.ts#criticalWakeAlerts`, `shouldWakeEarlyForAlerts` |
| Poultry next actions | flock / batch ids | `poultry.ts#poultryNextActions`, `observe.ts#observationPoultryNextActions` |
| Pest and weed alerts | field / zone ids, profile id | `pestForecastAlerts`, `weedManagementAlerts`, `pestProfileDisclosure` |
| Postharvest / value-added | lot / batch ids | `postharvestAlerts`, `valueAddedAlerts` |
| Perennial | block / field ids | `perennialPaybackAlerts` |
| Fish outlet refusal | pond id, code | `fishOutletRefusalAlerts` |
| Forage feed safety | lot ids | `forageFeedSafetyAlerts` |
| Deep compaction | field ids | `deepCompactionCarryoverAlerts` |
| Deadlines | contract / specialty / option / insurance ids | `namedDeadlines` |
| Forced window | `nav:insolvent:<n>`, `cash:negative:<n>`, loan/payment ids capped at 8 | `forcedWindowDeadline` |

Every list is bounded (prompt floors, `MAX_ASSET_WATCH_ROWS`, `MAX_FORCED_WINDOW_IDS = 8`), and a capped list is a documented truncation rather than a silent one where the alert publishes a count (e.g., inventory lists).

## Verdict

Gate 4 passes: each alert family names ids from the persisted records it projects, and the coupling (herd → lots, field → zones, machine → order) is the same one settlement reads.
