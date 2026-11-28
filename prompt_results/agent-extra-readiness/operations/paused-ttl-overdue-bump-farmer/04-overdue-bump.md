# 04 — Overdue bump

## Question
Nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?

## Documented intent
`lat.md/scheduler.md:53`: 7 one-per-night visibility boosts, not a runaway.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP:57 = 7`; `src/farmbench/engine/scheduler/index.ts:1972-1979` increments `priority` by 1 and `overdueBumps` by 1 only while `bumps < OVERDUE_BUMP_CAP`, switching notice text to "bump budget spent, priority held" at `:1987-1989`. `overdueDays:402-417` gives whole days; `isOverdue` gates the branch (`:1953`).

## Verdict
**WORKS for the overdue path (Medium external gap).** A separate tool, `reorder_work_order` (`carry-over.ts#reorderWorkOrder:355-364`; `registry/scheduler.ts:489-543`), sets any safe-integer priority with no cap, so an agent can make work jump priority unbounded through a different tool — the cap is not a global priority bound.

## Fix
Apply an agent-facing priority band to `reorder_work_order`, or scope the documented cap explicitly to overdue bumps.

**Evidence:** source-verified (`carry-over.ts#OVERDUE_BUMP_CAP:57`, `#reorderWorkOrder:355-364`, `scheduler/index.ts:1972-1979`, `registry/scheduler.ts:489-543`). No overdue run was executed.
