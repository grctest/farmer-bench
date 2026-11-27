# 03 — Batch execute

## Question
Does `invokeBatch` apply each step through the tool path in order?

## Documented intent
Docs: `invokeBatch` runs multi-call rounds transactionally with rollback.

## Source-verified trace
`dispatcher.ts#invokeBatch`:1606-1697: size/phase-advancement guards (1610-1634), snapshot (1635), `for (const call of calls)` → `invokeToolInternal(..., countRound=false)` (1645-1652), results collected in order.

## Runtime probe
Runtime-probed with `--seed 1`: batch `[borrow_operating_line(5000), audit_missing_second_call]` returned codes `OK,UNKNOWN_TOOL` in call order.

## Verdict
**WORKS** — ordered application confirmed by probe.

## Finding and fix
No defect.

**Fix:**
