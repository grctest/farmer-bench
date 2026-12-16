# Stage 6 — Multi-day sleep

Question: does an advance spanning several days still trigger each intervening phase commit?

## What works

- **source-verified** `runner/phase-controller.ts#parseSleepRequest` accepts only safe
  integers 2..30 (falls back to a single-phase advance otherwise) and defaults `interrupt` to
  `critical`.
- **source-verified** `runner/phase-advance.ts#advanceSleepDays` (phase-advance.ts:287) loops
  until it has reached `wakeInDays` mornings, calling `advanceInteractivePhase` once per phase.
  That path goes through `advanceSessionPhase` → `endPhase` → `runTick`, so every intervening
  phase advances the clock once and commits its snapshot/transcript.
- **source-verified** the loop checks bankruptcy *before* each step, wakes early on critical
  alerts, suppresses (and counts) reflection windows, and is bounded by
  `wakeInDays * MAX_END_DAY_TRANSITIONS` (5) so a stuck clock throws instead of hanging.
- **source-verified** `runner/dispatcher.ts#clampSleepToHorizon` clamps a request to the
  session's absolute horizon.

## Gaps

- `clampSleepToHorizon` returns `Math.max(1, remaining)`; when `remaining` is 0 or negative the
  clamp still yields a one-day sleep, so the run advances a full day past the declared horizon
  before stopping.

## Fix

- In `dispatcher.ts#clampSleepToHorizon`, when `remaining <= 0` return a zero-day outcome (or
  refuse with a horizon error) instead of `wakeInDays: 1`.
