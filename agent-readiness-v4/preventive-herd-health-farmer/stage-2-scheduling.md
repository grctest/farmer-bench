# Stage 2 — Scheduling (v4)

## Intended behavior

`prompts/48` §3.2 requires adding and rescheduling bounded programme tasks with costs, intervals and skill floors.

## Current state

**Works (FIX-1 preserved).** `scheduleHealthProgramme` (`src/farmbench/engine/herd-health-programme.ts:81-128`) commits a bounded task record and reschedules by kind; `MAX_HEALTH_TASKS_PER_HERD = 12` is validated (`src/farmbench/engine/state/invariants-extra.ts:415`). All five `HEALTH_TASKS` kinds are accepted (`src/farmbench/tools/registry/herd-health.ts:30-46`); probe `schedule_health_programme {herdId:'H-001', kind:'scc'}` returned OK.

**Broken/missing.** PHH-6 still-open: `runHealthDiagnostic` never checks `taskIsDue` (`herd-health-programme.ts:131-226` vs `:238-`), so a same-day repeat is accepted — probe ran `scc` twice successfully. PHH-11 still-open: scheduling/running does not stamp the care ledger (`recordCareTask` absent).

## Fix

Enforce `taskIsDue` (or charge a non-stacking early re-dose) and call `recordCareTask` on success.

## Verdict

Scheduling is bounded and real, but intervals do not bind and care duties are not credited.
