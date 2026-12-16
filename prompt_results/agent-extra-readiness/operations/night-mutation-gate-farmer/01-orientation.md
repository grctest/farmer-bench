# Stage 1 — Orientation

Question: does the agent see that the current phase is Night before choosing an action?

## What works

- **source-verified** `src/farmbench/engine/observe.ts#buildObservation` returns `phase` and
  `tick` from `state.clock` (observe.ts:4327-4334), and `runner/dispatcher.ts#sessionPhase`
  returns the same phase (or `reflection`) used by every gate.
- **source-verified** the Night window is published in `engine/clock.ts#PHASE_WINDOWS`
  (`night: 21:00-06:00`, `interactive: false`, `maxRounds: 0`), and
  `runner/phase-advance.ts` reports `roundLimit: 0` in the Night phase diagnostic.
- **committed-artifact** `tests/unit/runner/agent-i-observability.test.ts:563` asserts
  `PHASE_WINDOWS.night.maxRounds === 0`.

## Gaps

- The observation shows the phase name but not the Night-specific rule ("mutations blocked;
  reads and end_phase allowed"), so an agent must discover the gate by rejection.

## Fix

- In `observe.ts#buildObservation`, add a `phasePolicy: { interactive, maxRounds, allowedWhileNonInteractive: ['get_*', 'end_phase', 'end_day'] }` derived from `PHASE_WINDOWS`.
