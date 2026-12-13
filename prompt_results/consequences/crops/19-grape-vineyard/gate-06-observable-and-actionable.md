# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_perennial_status`, `get_perennial_profiles` |
| Handler | `perennialBlockAlerts`, `perennialBlockView` |
| What is disclosed | Prune overdue with window/next-open/severity; thin overdue; winter injury with prune tool; disease with removal tool; unharvested bearing year with harvest tool |
| Enabling tool integrity | `prune_perennial_block`, `thin_perennial_fruit`, `remove_perennial_block`, `harvest_perennial_block` all registered |
| View | Age, years to bearing, horizon, bears-within-horizon, load, health, disease, last prune/thin, next tool, next harvest year |
| Exact source symbol | `perennialBlockView`, `perennialBlockAlerts` |
| Evidence class | source-verified |
