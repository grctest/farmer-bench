# Stage 4 — Lightning gating

**Verdict: Spray/harvest closed; crew pause is advisory and delayed resume is inert.**

## Design intent

Lightning probability should close harvest and crew safety work, with a restart delay the agent can act on.

## What works

- [source-verified] `assessWorkWindow` marks all three operations `LIGHTNING_WINDOW`/closed on a lightning day (`work-windows.ts:138-200`); `workWindowAlerts` raises a high-severity lightning notice (`:272-280`).
- [source-verified] Paused orders are held (not silently resumed) on lightning codes (`engine/scheduler/carry-over.ts:535-553`), with `enablingTool` and `restartDelayHours`.

## What is broken or missing for the agent

- [source-verified] `restartDelayHours: 2` (`work-windows.ts:77`) is only echoed to the agent (`registry-work-orders.ts:432`, `scheduler.ts:1366`, `carry-over.ts:552`); no timer/phase consumer resumes a held order after 2 h and no `resumeAfter` stamp exists in `src/**` (H2).
- [source-verified] A lightning-blocked hold is evaluated *after* the `!context.windowOpen` cancel in `carry-over.ts:519-553`, so an expiring agronomic window cancels the order before the hold reason is shown (M3).

## How to fix

- Add `resumeAfter` to `ResumeDecisionContext` and consume it in the Morning/Night resume driver; reorder the work-window hold ahead of the agronomic cancel for smoke/lightning/trafficability codes.

## Renewal (current source)

Stage is partially functional: lightning closes spray/harvest and paused orders are held (`carry-over.ts:535-553`), but `restartDelayHours` has no timer consumer (F2) and an agronomic cancel can preempt the hold (F3).
