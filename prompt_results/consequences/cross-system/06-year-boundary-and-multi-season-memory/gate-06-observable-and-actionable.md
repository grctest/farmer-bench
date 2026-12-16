# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`.
- Year-stamped notices: `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex`; deadline arithmetic `src/farmbench/engine/observe-alerts.ts#daysUntilYearDay`, `#namedDeadlines`, `#noticeEnablingTool`.
- Perennial payback and deep-compaction alerts: `#perennialPaybackAlerts`, `#deepCompactionCarryoverAlerts` (with `DEEP_COMPACTION_CARRYOVER_ID`, `DEEP_COMPACTION_ENABLING_TOOL = get_soil_report` and `COMPACTION_PROJECTION_ID` for the advisory).
- Enabling tools validated against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
- Residual: the compaction alert describes a carry the engine never applies (F-06-01), which is misleading but not a dead tool.
