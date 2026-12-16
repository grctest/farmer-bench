# Stage 5 - Deadline slice

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `deadlines` merges near-term obligations/scheduled rows, the named set
  filtered to `[-7, 60]` days, and a forced Dec 10 cutoff row when the named set
  did not include it (observe-views.ts:5093-5127).
- The merged list is sorted by `daysUntil` ascending, then id
  (observe-views.ts:5127-5129), so the nearest date is first and the order is deterministic.
- Rows carry `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`,
  `amountCents` and optional `enablingTool` (observe.ts:2072-2100).

## What is broken or missing

- The named filter drops rows older than seven days overdue
  (`daysUntil >= -7`, observe-views.ts:5096-5097), so an unpaid lease notice or
  contract delivery eight days late vanishes from the slice while still
  actionable and still unpaid. The near-term branch has no such floor, so the
  two halves behave differently.
- No dedupe across sources: an obligation id and a named id for the same due
  event can both appear.
- No `total`/truncation marker: the slice is unbounded (every obligation within
  the window), so a long payable wall inflates the prompt.

## Fix

- Keep overdue named rows (or cap them with an explicit `overdueN` count),
  dedupe by kind+due date, and bound the slice with a published limit.
