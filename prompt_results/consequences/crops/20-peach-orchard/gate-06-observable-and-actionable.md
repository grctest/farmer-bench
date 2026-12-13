# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_perennial_status`, `get_perennial_profiles` |
| Handler | `perennialBlockAlerts`, `perennialBlockView` |
| What is disclosed | Prune overdue (severity rises 30 days late) with window/next open; thin overdue; winter injury with prune tool; disease with removal tool; unharvested bearing year with harvest tool |
| Enabling tool integrity | All named tools are registered |
| View | Age, years to bearing, horizon, bears-within-horizon, load, health, disease, last prune/thin, next tool, next harvest year |
| Exact source symbol | `perennialBlockView`, `perennialBlockAlerts` |
| Evidence class | source-verified |
