# Stage 6 — Multi-day sleep

**Agent question:** (a) does an advance that spans several days still trigger each intervening
phase commit, and (b) does the horizon clamp behave as documented? This is the prompt's suspected
dead/advisory seam.

## Documented contract (committed-artifact)

- `lat.md/simulation.md#Sleep and multi-day advance`: sleep is the only tool path that crosses
  multiple days; it is bounded and clamped; "Sleep advances phase by phase through the normal
  cascade, so every simulated phase still commits a snapshot and transcript."
- `lat.md/runner-internals.md#Phase control and reflection`: `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5`;
  `parseSleepRequest` accepts a safe integer `wake_in_days` in `(1, 30]`; reflection windows are
  suppressed during sleep and counted.
- `lat.md/tools.md#Dispatcher sessions`: "`clampSleepToHorizon` keeps multi-day sleeps inside the
  attempt horizon".
- `lat.md/simulation.md#Phase clock`: `invokeToolCore` rejects mutations on a resumed/forced night
  session but keeps reads, `dry_run` previews and phase-advance tools callable.

## Source evidence (source-verified)

- **Tool (advisory only):** `src/farmbench/tools/registry/clock.ts#clockToolEntries` `end_phase`
  validates `reflect`/`wake_in_days` (1–30)/`interrupt` and returns `{ state, code: 'OK', data: {
  phase, day, sleep: { days, interrupt, wouldWakeNow, wakeTriggers } } }` **without changing state**.
  The comment at lines 68–70 states "the dispatcher still advances the clock".
- **Dispatcher routing:** `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (lines 1651–1680):
  on `end_phase` OK, `parseSleepRequest(args)` → `clampSleepToHorizon(session, requested)` →
  `advanceSleepDays(session, nextRun, sleep)`; the envelope merges the executed outcome
  (`requestedDays`, `simulatedDays`, `reflectionsSkipped`, `wakeReason`, `clampedToDays`) with the
  tool's advisory preview. Non-sleep `end_phase` takes `advanceInteractivePhase` (line 1682).
- **Parser:** `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (lines 41–58) returns
  `null` for `wake_in_days <= 1` (single-phase advance) or out of 1–30; `interrupt` defaults to
  `critical`. `#MAX_END_DAY_TRANSITIONS = 5` (line 20).
- **Cascade (the commit path):** `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (lines
  287–372) loops `while (mornings < request.wakeInDays)` and on each iteration calls
  `advanceInteractivePhase(session, current, current.state.clock.phase)` → `advanceSessionPhase` →
  `endPhase` → `runTick` → `commitSessionPhase` → `commitPhase`. It checks bankruptcy before each
  step, wakes early on critical alerts, suppresses/counts reflection windows, and guards at
  `wakeInDays * MAX_END_DAY_TRANSITIONS`.
- **Horizon clamp:** `dispatcher.ts#clampSleepToHorizon` (lines 859–871) returns the request unchanged
  when no horizon, else clamps to `Math.max(1, remaining)`.
- **Other horizon guards:** `dispatcher.ts` line 1400–1425 blocks plain `end_phase` at the horizon
  in evening/night; lines 1453–1475 block `advance_one_day`; the provider loop
  (`season/attempt.ts:566`) exits at the exclusive horizon bound. Sleep is the only advance path not
  otherwise hard-blocked there, which is why the clamp matters.
- **Live helper callers:** `closeDayIfReflecting` is called by `phase-controller.ts#advanceDriverDay`,
  which is called by `runner/lifecycle-drivers.ts:1712`; `criticalAlertIds` and
  `MAX_END_DAY_TRANSITIONS` are consumed by `phase-advance.ts`, and `parseSleepRequest` by the
  dispatcher. No published phase-controller helper is dead.

## What works

- **Suspected seam disproved:** a multi-day sleep does *not* jump past a phase commit. Every
  intervening phase goes through the same `advanceInteractivePhase → advanceSessionPhase → endPhase →
  runTick → commitSessionPhase` chain as a single `end_phase`, so each phase boundary commits exactly
  once and the tick count advances by one per phase. A 2-day sleep from morning produces the same
  four-ticks-per-day commit sequence as eight single `end_phase` calls.
- Reflection windows during sleep are suppressed (not woken for) and counted; bankruptcy freezes the
  clock and stops the cascade rather than spinning it.

## What is broken or missing for an AI agent

- **F1 (Low):** `clampSleepToHorizon` uses `Math.max(1, remaining)`, so at `remaining <= 0` it still
  returns a one-day sleep instead of refusing. In the standard provider loop `remaining >= 1`, so a
  clamped sleep lands exactly on the exclusive horizon bound (tick 1460 — the correct end-of-year
  state); the overshoot is reachable only by a direct/dashboard caller at or past the horizon. This
  contradicts `lat.md/tools.md#Dispatcher sessions`'s "keeps multi-day sleeps inside the attempt
  horizon". Fix: return a zero-day/refusal outcome when `remaining <= 0`, short-circuit
  `advanceSleepDays` for `wakeInDays <= 0`, and add an explicit `absoluteRunDay` upper-bound guard in
  `advanceSleepDays`; align the doc.

## Verdict

**WORKING** — the suspected skipped-commit seam is not present. One Low defensive clamp gap (F1).
No runtime probe was run.
