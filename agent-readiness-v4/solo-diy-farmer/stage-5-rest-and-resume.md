# Stage 5 — Rest and resume (v4)

## Intended behavior

`prompts/04-solo-diy-farmer.md` §3.5 requires `end_day`, sleep, night settlement, carry-over and auto-cancel of paused/overdue orders when the owner cannot work, with orders surviving a rest day.

## Current state

**Works.** `end_day` outside reflection returns `NOT_IN_REFLECTION` with a `skippedDay` preview, and `advance_one_day` is the explicit one-day step (`src/farmbench/runner/dispatcher.ts`, N2 fixed, registered in `src/farmbench/tools/registry/labor.ts`). Owner-only night domain passes run at `src/farmbench/engine/labor-system.ts#runNightDomainPasses:538` call sites. Night carry-over exempts `paused_owner_injury` orders while the owner is unavailable and resets `pausedDay` (`src/farmbench/engine/scheduler/index.ts:1017-1036`), and `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`) is wired through the scheduler tool group (`src/farmbench/tools/registry/scheduler.ts`) — S6 fixed. Active orders re-check qualification (S7 fixed).

**Broken/missing.** No v3 rest/resume defect remains. NEW-1's static alternatives can point a convalescent at the unavailable `rest_until_fit` at the moment of blockage, but the underlying rest/resume machinery itself is intact.

## Fix

Apply the NEW-1 alternative-derivation fix; otherwise preserve the existing regressions.

## Verdict

Rest, night settlement and carry-over are fully wired for a solo owner.
