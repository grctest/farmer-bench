# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_perennial_status`, `get_perennial_profiles`, field status |
| Handler | `perennialBlockAlerts`, `perennialBlockView` (`src/farmbench/engine/perennial-blocks.ts`) |
| What is disclosed | Prune overdue (medium/high after 30 late days) with window and next open day; thin overdue (low/medium); winter injury percentage with `prune_perennial_block`; disease percentage with `remove_perennial_block`; unharvested bearing year after thin window with `harvest_perennial_block` |
| Enabling tool integrity | All four enabling tools are registered in `perennialBlockToolEntries` |
| View fields | `ageYears`, `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool`, `nextHarvestYearIndex` |
| Exact source symbol | `perennialBlockView`, `perennialBlockAlerts` |
| Evidence class | source-verified |

Alerts name ids, severity, windows and enabling tools in time for the agent to act.
