# 04 — Failure trigger

## Question
Does a mid-batch failing step abort deterministically and skip later calls?

## Documented intent
`lat.md/tools.md#Dispatcher sessions`: rollback on the first failure so no phantom phase is left.

## Source-verified trace
`src/farmbench/runner/dispatcher.ts#invokeBatch:1675-1688`: `if (!result.ok) { restoreSessionMutable(session, snapshot); ...; break; }`. `ToolEnvelope.ok` is derived from the tool status in `invokeToolCore`; a failing tool handler's non-OK envelope therefore triggers the branch. `preCached`/`hasUncachedCall` (`:1659-1664`) prevent an idempotent replay from being charged twice.

## Runtime probe
**runtime-probed:** `--seed 1`, batch `[borrow(5000), unknown_tool, borrow(7777)]` → only two envelopes returned (`VALIDATION_ERROR`, `UNKNOWN_TOOL`), confirming the third call was skipped.

## Verdict
**WORKS** on the exercised path.

## Fix
None.

**Evidence:** source-verified (`dispatcher.ts#invokeBatch:1675-1688`) + runtime-probed.
