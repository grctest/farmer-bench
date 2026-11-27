# 05 — Sleep / multi-day advance clamps

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/simulation.md#Sleep and multi-day advance`: bounded multi-day sleep with critical/bankrupt wake.

## Observed implementation

- `src/farmbench/runner/phase-controller.ts:26` — `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` (four phases plus one spare); comment at `:20-25` explains a correct cascade terminates in ≤4 transitions.
- `src/farmbench/runner/phase-controller.ts:53-70` — `parseSleepRequest` accepts only a safe integer `wake_in_days`/`wakeInDays` in `(1, 30]`; anything else returns null, and `interrupt` is `'none'` only when explicitly requested.
- `src/farmbench/runner/phase-controller.ts:42-45` — wake reasons: `completed`, `critical_alert`, `bankrupt`; `:72-75` `criticalAlertIds`.
- `src/farmbench/runner/dispatcher.ts:1315-1317` — end-day cascade breaks on `isBankrupt(nextRun.state)` rather than spinning.
- `src/farmbench/engine/clock.ts:82-96` — `clockAtTick` reconstructs year/day/phase for any tick.

## Assessment

Both clamps are explicit and conservative. Phase commits are addressed in `07-progress.md`.
