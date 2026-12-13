# Gate 6 — Observable and actionable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_perennial_status`, `get_perennial_profiles`, sale data |
| Handler | `perennialBlockAlerts`, `perennialBlockView`, `sellPerennialFruitLot` |
| What is disclosed | Prune overdue with window/next open/severity; thin overdue; winter injury with prune tool; disease with removal tool; unharvested bearing year with harvest tool; sale returns `provisional`, constant id, haircut and unhaircut value |
| Enabling tool integrity | All named tools are registered |
| Disclosure timing | The provisional tag is on the lot at harvest and repeated at sale, before further commitment; `get_perennial_profiles` publishes the profile |
| Exact source symbol | `perennialBlockView`, `perennialBlockAlerts`, `sellPerennialFruitLot` |
| Evidence class | source-verified |
