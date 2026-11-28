# Stage 5 — Crew readiness

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: PARTIAL — capability detail rich, due day/tool absent..

## What works
- `CrewReadinessObservation` (observe.ts 1023–1110) publishes skill, fatigue, certifications, `qualifiedOperations`, `overdueDutyIds`, `standingDuties` and `blockedHauls` (with `enablingTool: activate_work_order`).
- Producer `observe-views.ts#buildObservationContext` (2489–2665) computes overdue duties from `lastDoneYearIndex*365 + lastDoneDay + intervalDays`.

## What is broken / missing for an AI agent
- `standingDuties` contains only `{id, task, intervalDays}` — no `dueDay`, no enabling tool.
- `overdueDutyIds` is a coarse id list; the exact due day is computed then discarded.

## How to fix
- Add `dueDay` to each standing duty (the absolute-day formula already exists at 2518–2526) and attach the chore tool from `TASK_KIND_SPECS` in `engine/task-assignments.ts`.

## Evidence
- source-verified: `engine/observe.ts#CrewReadinessObservation`, `engine/observe-views.ts#buildObservationContext` (2489–2665).
- runtime-probed: `--seed 1` opening `readiness.crew = []` (no employed hands), so the crew gap is source-verified only.

## Stage verdict
PARTIAL — capability detail rich, due day/tool absent.
