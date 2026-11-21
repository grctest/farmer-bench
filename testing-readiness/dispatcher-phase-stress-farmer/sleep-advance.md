# Sleep / advance

**Verdict: GUARDED** for bounded parsing and per-phase persistence; **PARTIAL** for transcript timing and the `end_day` day-skip.

### Intent (docs)

`lat.md/simulation.md#Sleep and multi-day advance`: "Sleep is the only tool path that can cross multiple days, and it is bounded and clamped. `parseSleepRequest` parses the request, and `MAX_END_DAY_TRANSITIONS` bounds end-day cascades. Sleep advances phase by phase through the normal cascade, so every simulated phase still commits a snapshot and transcript." `lat.md/runner-internals.md#Phase control and reflection` and `#Phase advancement module`.

### Reality (source)

- `src/farmbench/runner/phase-controller.ts:26` — `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5`. `:53-70` — `parseSleepRequest` accepts integer `wake_in_days` in `(1, 30]` (reads `wake_in_days`/`wakeInDays`), default `interrupt:'critical'`. `:92-100` — `closeDayIfReflecting`; `:106-114` — `advanceDriverDay`.
- `src/farmbench/runner/dispatcher.ts:640-652` — `clampSleepToHorizon` clamps `wakeInDays` to the session's remaining `horizonEndAbsoluteDay`.
- `src/farmbench/runner/dispatcher.ts:1073-1121` — `end_day`: reflection close, or a guarded cascade with `guard > MAX_END_DAY_TRANSITIONS` throwing; outside reflection it returns `skippedDay` data (`:1108-1117`) after advancing a full day.
- `src/farmbench/runner/dispatcher.ts:1208-1236` — sleep path calls `advanceSleepDays`, resets round/lock/idempotency state, and reports `simulatedDays`, `reflectionsSkipped`, `wakeReason`, `clampedToDays`.
- `src/farmbench/runner/phase-advance.ts:275-359` — `advanceSleepDays` loops phase-by-phase via `advanceInteractivePhase`, guards at `wakeInDays * MAX_END_DAY_TRANSITIONS`, wakes early on critical alerts/bankruptcy, suppresses reflection windows.
- `src/farmbench/runner/phase-advance.ts:98-161,210-252` — each `advanceSessionPhase` calls `endPhase` then `commitSessionPhase` for every phase tick. `src/farmbench/engine/facade.ts:229-285` — `endPhase` runs `runTick`; `src/farmbench/engine/tick.ts#runTick:71-97` advances clock, runs systems, asserts invariants.
- `src/farmbench/runner/session-commit.ts:54-94` — transcript slice is taken **before** the current call's `recordTranscriptEntry`, so a call's entry rides the following commit.

### Observed (seed 1, probe1 / probe3 / probe3b)

`parseSleepRequest` (pure): `{}`→`null`, `{wake_in_days:1}`→`null`, `{wake_in_days:2,interrupt:'none'}`→`{2,'none'}`, `{wakeInDays:30}`→`{30,'critical'}`, `31`→`null`, `2.5`→`null`, `{wake_in_days:3,interrupt:'bogus'}`→`{3,'critical'}`.

3-day sleep with a real `openRunStore` (`end_phase {wake_in_days:3, interrupt:'none'}`):
- Envelope `OK`; `sleep.days:3`, `interrupt:'none'`, `simulatedDays:3`, `reflectionsSkipped:3`, `wakeReason:{reason:'completed'}`, `quietDay:true`.
- Clock `{yearIndex:0, day:4, phase:'morning', ticks:12}`; state hash `89fa3529cb147bc9b8dcf76f7f4b574feb428ffe1ecc61c8cfe6b659ddeda2b0`.
- **12 day logs** (phases `morning,afternoon,evening,night` ×3; ticks 0–11) and **13 snapshots** (ticks 0–12) — no tick gaps.
- **Transcript entries immediately after sleep: 0.** After one `get_observation`: still 0. After the next `end_phase`: 2 entries (the sleep `end_phase` at tick 0 and `get_observation` at tick 8). Entries are eventually committed, one phase late.

`end_day` on a non-reflecting morning advances a full day and reports `skippedDay.cause:'end_day outside reflection advances a full day'` with `enablingTool:'end_phase'`.

### Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md` **N2** and `stage-3-work-orders-and-labor.md`: "`end_day` on a quiet morning advances a second full day." Current source now discloses it in the envelope (`dispatcher.ts:1108-1117`) — mitigated, not removed.
- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md:85-87` N1: reflection-round lockout — fixed in current code (see `phase-budgets.md`).
- `lat.md/simulation.md#Sleep and multi-day advance` and `lat.md/runner-internals.md#Phase advancement module` claim "every simulated phase still commits a snapshot and transcript"; the snapshot half is verified, the transcript half is delayed by one commit.

### Assessment

**Guarded** on bounds, horizon clamp, per-phase snapshot/day-log commits, and zero harness errors across 12 simulated phases. **Partial** on the transcript tail (finding F-04) and the still-present `end_day` day-skip (finding F-07, disclosed rather than fixed).
