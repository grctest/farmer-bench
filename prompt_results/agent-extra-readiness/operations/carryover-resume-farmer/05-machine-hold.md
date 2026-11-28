# 05 — Machine hold

## Question
Is `MACHINE_HOLD_DAYS` honored before a held order can resume?

## Documented intent
`lat.md/scheduler.md:53`: 5-day machine hold; `isStale` releases the binding after the hold.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS:27 = 5`; `#isStale:280-289` uses strict `> MACHINE_HOLD_DAYS`; `#releaseStaleMachine:297-309` nulls `machineId`. Live callers: `src/farmbench/engine/scheduler/index.ts:1925` (nightly release), `:1369` (handover reassign via `#reassignStaleMachine:319-338`). The resume loop at `scheduler/index.ts:1410` skips machine-less pauses until reassigned.

## Verdict
**WORKS (source-verified).** The hold is a real state mutation that gates resume, not an advisory counter.

## Fix
None.

**Evidence:** source-verified (`carry-over.ts#MACHINE_HOLD_DAYS`, `#isStale`, `#releaseStaleMachine`, live callers `scheduler/index.ts:1925`, `:1369`). No runtime probe for a 5-day hold was run.
