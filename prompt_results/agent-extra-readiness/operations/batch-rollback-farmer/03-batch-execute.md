# 03 — Batch execute

## Question
Does `invokeBatch` apply each step through the tool path in order?

## Documented intent
`lat.md/tools.md#Dispatcher sessions`: batch calls run transactionally in call order.

## Source-verified trace
`src/farmbench/runner/dispatcher.ts#invokeBatch:1627-1741` guards size (`:1631-1640`) and misplaced phase-advancement calls (`:1641-1655`), then snapshots (`:1656`) and loops `for (const call of calls)` calling `invokeToolInternal(..., countRound=false)` (`:1666-1674`), collecting envelopes in order. A failing step's result is pushed before the rollback branch (`:1674-1676`), so response order matches call order.

## Runtime probe
**runtime-probed:** `--seed 1`, `invokeBatch([borrow_operating_line(5000), unknown_tool, borrow_operating_line(7777)])` → codes `VALIDATION_ERROR, UNKNOWN_TOOL`; third call never ran; live hash unchanged after rollback.

## Verdict
**WORKS** — ordered application and short-circuit confirmed.

## Fix
None.

**Evidence:** source-verified (`dispatcher.ts#invokeBatch:1627-1689`) + runtime-probed (`08-evidence-and-settlement.md`).
