# 04 — Failure trigger

## Question
Does a mid-batch failing step abort deterministically and skip later calls?

## Documented intent
Docs: rollback on the first failure so no phantom phase is left.

## Source-verified trace
`dispatcher.ts`:1654-1667 — `if (!result.ok) { restoreSessionMutable(session, snapshot); ...; break; }`. The failing tool's envelope propagates from `invokeToolCore` (`!ok` computed at :1562-1564 from `toolStatusForCode`). A third call in a batch would not run after a failure.

## Runtime probe
Runtime-probed (`--seed 1`): second call `UNKNOWN_TOOL` triggered restore; no third call was submitted in the probe. The `break` is source-verified.

## Verdict
**WORKS** on the exercised path.

## Finding and fix
No defect.

**Fix:**
