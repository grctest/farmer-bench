# Stage 5 — Cross the boundary

Question: use a bounded multi-day sleep to move to and past day 365.

## What works

- `src/farmbench/runner/phase-controller.ts#parseSleepRequest` accepts `wake_in_days` in (1, 30] and `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` bounds each day's cascade; `src/farmbench/runner/phase-advance.ts#advanceSleepDays` rejects a cascade exceeding `wakeInDays * MAX_END_DAY_TRANSITIONS` (source-verified).
- The clock rolls day 365 into the next `yearIndex` (`advancePhase`), and each simulated phase still commits a snapshot and transcript.
- `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` keeps the sleep inside the attempt horizon.

## What is broken or missing

- Nothing; the boundary crossing is the normal clock path.

## Evidence

- Source-verified: `phase-controller.ts`; `phase-advance.ts`; `dispatcher.ts#clampSleepToHorizon`.
