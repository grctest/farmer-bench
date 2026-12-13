# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Second-season cover seeding, termination, grazing; repeated intercrop cycles |
| Handler | `plantIntercrop` allows a new seam once `terminatedYearIndex` is set; `applyCoverTermination` writes a fresh history row each year |
| Second season reaches terminal state | Yes: each year's terminate clears the stand and posts at most one service credit; a cover stand can be re-planted in the next Sep–Oct window |
| Guard paths fail safely | `terminateIntercrop` returns `PRECONDITION_FAILED` on a duplicate termination and `ENABLING_TOOL_REQUIRED` from the tool when no seam exists; grazing below 800 kg/ha returns `PRECONDITION_FAILED` with no N credit |
| Support cost vs viability | Whole-field: seed debit + termination work order. Intercrop: seed debit only, termination free, N re-banked every 30+ days (economically repeatable without a per-year cap) |
| Harness faults | No harness fault found; the dead `harvest` cover branch and the dead bound-order branch in `terminate_intercrop` are code-path defects, not crashes |
| Exact source symbol | `plantIntercrop`, `terminateIntercrop`, `INTERCROP_MIN_TERMINATION_AGE_DAYS` |
| Evidence class | source-verified |

A second season is repeatable. The economical weakness is the unwatermarked, cost-free intercrop termination, which lets N be re-minted within a single year.
