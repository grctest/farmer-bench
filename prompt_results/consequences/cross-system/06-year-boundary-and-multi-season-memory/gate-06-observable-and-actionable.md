# Gate 06 — Observable and actionable

New-year observation discloses carried cause, severity, ids, deadline and enabling tool.

- Perennial payback alerts: `perennialPaybackAlerts` (`observe-alerts.ts:1007`), surfaced in
  `observe.ts:3326` and `observe-views.ts:3402`.
- Deep-compaction carryover alerts: `deepCompactionCarryoverAlerts`
  (`observe-alerts.ts:2418-2447`) emit `${DEEP_COMPACTION_CARRYOVER_ID}:${field.id}` with
  `enablingTool: get_soil_report` (`:3444`).
- Weed / carryover alerts distinguish advisory projections from persisted state
  (`observe-alerts.ts:2103-2170`), with `projectWeedSeedbank` labeled as one-season-ahead and
  excluded from settlement.
- Named deadlines use `daysUntilYearDay`/`namedDeadlines` and resolve enabling tools.

**Gap (F-01):** the deep-compaction alert discloses a carried value that is not the value
actually persisted and priced.

Verdict: **partial** (source-verified alerts; one disclosure inconsistency).
