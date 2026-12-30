# Multi-day sleep

## Scope

Does an advance that spans several days still trigger each intervening phase commit?

## Contract

- `end_phase` with `wake_in_days` (2–30) is parsed by `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:41-58`) and clamped to the attempt horizon by `clampSleepToHorizon` (`src/farmbench/runner/dispatcher.ts:869-889`).
- `advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:287-367`) loops over mornings, calling `advanceInteractivePhase` for each phase transition, so every phase still goes through `advanceSessionPhase` → `endPhase` → `runTick` → commit.
- Reflection windows are suppressed and counted during sleep; critical alerts or bankruptcy wake early.
- `lat.md/simulation.md#Sleep and multi-day advance` says sleep advances phase by phase through the normal cascade, so every simulated phase commits a snapshot and transcript.
- `MAX_END_DAY_TRANSITIONS` is `PHASES.length + 1` = 5 (`src/farmbench/runner/phase-controller.ts:20`), bounding the cascade.

## Runtime evidence (seed 1)

Probe: `probes/probe-sleep.seed1.ts` (`probes/probe-sleep.seed1.out`).

- One `end_phase` call with `{ wake_in_days: 2, interrupt: "none" }`:
  - clock: tick 0 → tick 8, `{ day: 3, phase: "morning" }`
  - `sleep.simulatedDays: 2`, `sleep.reflectionsSkipped: 2`, `sleep.wakeReason: { reason: "completed" }`
  - persisted phase commits: ticks `0..7`, phases `morning..night` twice — 8 commits, no interval skipped.
- A separate seed-1 session stepped 8 ticks manually (closing reflection with `end_day`) produced the identical clock and the identical final state hash `11c0c7b3856e8d54189fe608f31443ea9faa57bc0e471d7fecd5b5c10ae99bf3` (`sameFinalClock: true`, `sameFinalStateHash: true`).
- Horizon clamp: a session with `horizonEndAbsoluteDay: 0` calling `end_phase` with `{ wake_in_days: 5 }` returned `simulatedDays: 0`, `clampedToDays: 0`, and left the clock at tick 0. No day boundary was crossed.
- The `end_day` tool is **not** the multi-day path: outside reflection it returns `NOT_IN_REFLECTION` (probe `01`/core output). The working path is `end_phase` with `wake_in_days` or `advance_one_day`.

## Verdict

**Pass.** Multi-day sleep commits every intervening phase exactly as single-phase stepping does and cannot cross the attempt horizon.

