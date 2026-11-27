# Stage 5 — Night advance

See [README.md](README.md). This stage asks whether the window and its alerts advance correctly each night so restrictions track the season. **Works.**

## What works

- `advanceWorkWindowNight` (`src/farmbench/engine/work-windows.ts:104-119`) caches the **upcoming** day (`clock.day + 1`, rolling year at 365) and computes flags with the real run seed — both prior off-by-one and mixed-seed defects are fixed. Its docstring at :100-103 records the `runTick`-advances-clock-first rationale ([[lat.md/simulation#Tick ordering]]).
- It is called from the shared night domain pass (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`) for owner-only and crewed farms, so the seam refreshes every night.
- `createClimateSystem` (`src/farmbench/engine/weather.ts:944-961`) default-enables the seam with the run seed on the first climate tick, so a seeded year contains smoke/lightning without an explicit tool call (prior "opt-in never enabled" defect resolved).
- `workWindowForDay` includes `yearIndex` in its RNG coordinate (`:55-60`), so multi-year flags differ.

## What is broken / missing for an agent

1. `enableWorkWindows` can still be called from the tool with the literal seed `'farmbench'` (`src/farmbench/tools/registry/work-windows.ts:34`), producing a one-day mismatch if an agent enables before the first climate tick.
2. `restartDelayHours` is cached but not consumed anywhere (stage 6) — the nightly alert says the window is closed but no downstream delay is applied.

## How to fix

- Pass `context.seed` into `enableWorkWindows` (or no-op an already-enabled seam) and consume `restartDelayHours` in the scheduler's resume logic.
- Add a 5-day night-advance test asserting morning reads match the current day's flags, including a year rollover.
