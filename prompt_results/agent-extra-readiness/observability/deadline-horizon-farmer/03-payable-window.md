# Stage 3 - Payable window

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Near-term obligations and scheduled items enter `deadlines` only when
  `daysUntil <= NEAR_TERM_DEADLINE_DAYS` (observe-views.ts:5099-5107), so the payable wall is the short window the lens expects.
- The same near-term items are in `cashFlow` every round
  (`lat.md/tools.md#Observations`), so the agent sees payables without opening a tool.
- `obligationDeadline` and `scheduledDeadline` are the single row builders
  (`src/farmbench/engine/observe-alerts.ts`, helpers at 292-360), and overdue obligations keep a negative `daysUntil`.

## What is broken or missing

- The filter has no lower bound: an obligation overdue by 100 days still appears every phase (good for urgency, but it can crowd the slice forever).
- `NEAR_TERM_DEADLINE_DAYS` is a separate constant from
  `NAMED_DEADLINE_HORIZON_DAYS`, so "about 3 days" is a source fact, not a doc-only claim.
- There is no per-kind grouping, so a term-loan due day and a payroll due day look alike.

## Fix

- Keep the unbounded overdue items but cap their count and rank them first, and group rows by `kind` with a count.
