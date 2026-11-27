# 04 — Overdue bump

## Question
Nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?

## Documented intent
Docs: 7 one-per-night visibility boosts, not a runaway.

## Source-verified trace
`carry-over.ts#OVERDUE_BUMP_CAP`:57 = 7; `scheduler/index.ts`:1972-1979 increments `priority` by 1 and `overdueBumps` by 1 only while `bumps < 7`; notice text switches to 'bump budget spent' at :1987-1989. `overdueDays`:402-417 gives whole days.

## Runtime probe
Not probed (no overdue run).

## Verdict
**WORKS** for the overdue bump path. **Gap (Medium):** `reorder_work_order` (`carry-over.ts#reorderWorkOrder`:355-364; tool `registry/scheduler.ts`:480+) sets any safe-integer priority with no cap, so a caller can still make overdue work jump priority unbounded through a different tool.

## Finding and fix
Apply an agent-facing priority band or explicitly scope the cap to overdue bumps in docs.

**Fix:** Medium
