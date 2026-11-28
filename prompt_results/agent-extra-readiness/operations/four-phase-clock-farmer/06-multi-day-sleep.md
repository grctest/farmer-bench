# 6. Multi-day sleep — every intervening commit survives

**Verdict: PASS (runtime-probed; stale premise resolved).**

## Contract / docs

`lat.md/simulation.md#Sleep and multi-day advance` — sleep is the only tool path crossing multiple days and advances phase by phase through the normal cascade; `runner-internals.md#Phase control and reflection`.

## Evidence

- **source-verified** — `src/farmbench/runner/phase-controller.ts#parseSleepRequest` accepts a safe integer `wake_in_days` in `(1,30]`, `interrupt` default `critical`; `MAX_END_DAY_TRANSITIONS = 5`. `src/farmbench/runner/phase-advance.ts#advanceSleepDays` calls `advanceInteractivePhase` per phase with the cascade guard.
- **runtime-probed** — `parseSleepRequest({wake_in_days:2})` → `{wakeInDays:2, interrupt:'critical'}`. A seed-1 `end_phase {wake_in_days:2}` advanced day 1/tick 0 → day 3/tick 8 with code `OK` and sleep evidence `{days:2, simulatedDays:2, reflectionsSkipped:2, wakeReason:{reason:'completed'}}`. Eight ticks for two four-phase days means no phase was skipped.

## What works

Multi-day sleep steps every intervening phase through the same commit path; reflection windows are suppressed and counted rather than dropping settlement.

## What is broken / missing

The prompt's suspected "sleep skips a phase commit" seam is stale (FC-03 resolved). No remaining defect.

## Fix

Correct the audit premise; keep a regression assertion of one commit per phase across a multi-day sleep.
