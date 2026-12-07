# Stage 6 - Scheduling response

Can the agent reschedule blocked work orders, and do they settle when the
window reopens?

## What works

- Dispatch refuses a closed order and leaves it for later
  (`src/farmbench/engine/scheduler/index.ts:1636-1641`).
- Paused orders are re-validated by `autoResumeDecision`, which returns a
  `hold` with the window code, enabling tool, `restartDelayHours` and a computed
  `resumeAfterTick` (`src/farmbench/engine/scheduler/carry-over.ts:640-697`).
- The scheduler honours `resumeAfterTick`: an order is skipped until the clock
  passes it (`src/farmbench/engine/scheduler/index.ts:1642-1645`,
  `:1746-1749`) and the value is written back when held (`:1659-1668`).
- The 21-day pause cap cancels a stuck order and books sunk cost
  (`src/farmbench/engine/scheduler/carry-over.ts:660-670`), so a closed window
  cannot strand an order forever.

## What is broken or missing

- The prompt's "restartDelayHours has no consumer" caveat is **stale**: it is
  consumed at `carry-over.ts:671-676` and enforced at `scheduler/index.ts:1642`.
  That is doc/prompt drift, not a code defect, but it misdirects an auditor.
- `strictResumeObservedEnabled` gates whether smoke/lightning are added to the
  `observed` conditions passed to the resume decision
  (`src/farmbench/engine/scheduler/index.ts:587-593`). With the flag off (the
  default), the separate `workWindow` argument still gates, but any consumer of
  `observed.smokeIndex`/`observed.lightningWindow` sees a weather-blind view.
- There is no agent-facing "reschedule" verb; the agent must cancel and
  recreate, or rely on the automatic hold. `manage_work_windows` exposes no
  reschedule action.

## Fix

- Update the prompt's post-remediation caveat to reflect that
  `restartDelayHours` is consumed.
- Always include smoke/lightning in `observedConditionsForOrder` when the seam
  exists, independent of the strict-resume flag.
- Add a `reschedule` action (or document the hold-and-resume path) to
  `manage_work_windows`.
