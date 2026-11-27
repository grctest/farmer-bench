# 05 — Machine hold

## Question
Is `MACHINE_HOLD_DAYS` honored before a held order can resume?

## Documented intent
Docs: 5-day machine hold, `isStale` releases the binding after the hold.

## Source-verified trace
`carry-over.ts#MACHINE_HOLD_DAYS`:27; `isStale`:280-289 uses `> MACHINE_HOLD_DAYS`; `releaseStaleMachine`:297-309 and `reassignStaleMachine`:319-338. Live callers: `scheduler/index.ts`:1369 (handover reassign), :1925 (nightly release). Resume loop at 1410 skips machine-less pauses until reassigned.

## Runtime probe
Not probed.

## Verdict
**WORKS** — the hold is a real state mutation (machineId nulled) that gates resume, not an advisory counter.

## Finding and fix
No defect.

**Fix:**
