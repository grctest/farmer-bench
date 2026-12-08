# Findings and fixes: four-phase clock

Ranked by severity. Evidence class is one of source-verified, committed-artifact,
runtime-probed, historical. No dispatcher probe was run (not authorized), so all findings are
source-verified and runtime is **not re-probed**.

## F01-1 (Medium, source-verified) Night recovery hint points at a tool Night rejects

- File/symbol: `src/farmbench/runner/dispatcher.ts#invokeToolCore`, night gate
  `dispatcher.ts:1153-1173`; enabling-tool hint at `dispatcher.ts:1097`.
- Why: When a morning-only tool is called at Night, the phase-availability rejection suggests
  `enablingTool: 'advance_one_day'` (`dispatcher.ts:1097`). But the Night mutation gate exempts
  only `end_phase` and `end_day` (`dispatcher.ts:1158-1159`), so `advance_one_day` is itself
  rejected with `PHASE_NOT_ALLOWED` at Night. The agent is told to use a tool it cannot use in
  the same phase. `end_phase` is the callable way out of Night.
- Exact fix: in the Night gate condition, either add `name !== 'advance_one_day'` to the
  exemptions, or (preferred, smaller) when `clockPhase === 'night'` report
  `enablingTool: 'end_phase'` at `dispatcher.ts:1097` instead of `advance_one_day`.
- Positive regression: at Night, call a morning-only tool → envelope names `end_phase`; call
  `end_phase` → clock advances night→morning.
- Negative regression: at Night, call `advance_one_day` → still rejected unless the exemption
  is chosen; a batched `[morning-only tool, end_phase]` still applies the gate to each atomic
  call.
- Re-verified: `dispatcher.ts:1097` still names `advance_one_day`; the Night gate
  (`:1153-1173`) still exempts only `end_phase`/`end_day`; `advance_one_day` declares phase
  `M/A/E` (`tools/registry/labor.ts:840-845`), so it is unavailable at Night (source-verified).

## F01-2 (Low, source-verified) Bankruptcy freezes the clock, capping a year below 1460 ticks

- File/symbol: `src/farmbench/engine/facade.ts#endPhase` (`facade.ts:340-342`).
- Why: `endPhase` returns the run unchanged when `isBankrupt(run.state)`, and the sleep/end-day
  loops deliberately break on bankruptcy (`phase-advance.ts:319-326`,
  `dispatcher.ts:1394`). A full 365-day tick count is therefore only guaranteed for solvent
  runs; a bankrupt run stops at its last tick.
- Exact fix: keep the economic freeze, but record `clockFrozen: true` and the terminal tick in
  the run/attempt manifest so tick-count evidence can distinguish "frozen" from "clock bug";
  optionally advance a bookkeeping tick without running systems.
- Positive regression: bankrupt run → manifest shows frozen clock and terminal tick.
- Negative regression: solvent run → reaches 1460 ticks at year rollover.
- Re-verified: `endPhase` still returns early on bankruptcy (`facade.ts:340-342`); the
  `end_day`/`advance_one_day` cascade still breaks on bankruptcy (`dispatcher.ts:1389-1399`);
  sleep still checks bankruptcy before stepping (`phase-advance.ts:317-326`) (source-verified).

## F01-3 (Low, source-verified) Two authorities for phases-per-day

- File/symbol: `src/farmbench/engine/clock.ts#PHASES` (`clock.ts:4`) and
  `src/farmbench/core/calendar.ts#PHASES_PER_DAY` (`calendar.ts:21`).
- Why: `clockAtTick` divides by `PHASES_PER_DAY` but indexes phases by `PHASES.length`
  (`clock.ts:86-87`), while `advancePhase` walks `PHASES`. The two constants are documented
  mirrors; if one changes, `clockAtTick` and `advancePhase` can disagree about tick→phase.
- Exact fix: derive one from the other (e.g. in clock.ts assert
  `PHASES_PER_DAY === PHASES.length` at module load, or re-export
  `PHASES_PER_DAY` from `PHASES.length`) and keep calendar importing the clock-owned count.
- Positive regression: a test asserts `clockAtTick(n).phase === phaseAfterNApplies(n)` for
  n across a year.
- Negative regression: temporarily changing one constant fails the assertion instead of
  silently skewing day/phase reconstruction.
- Re-verified: `PHASES` has four entries (`clock.ts:4`); `PHASES_PER_DAY = 4`
  (`calendar.ts:21`); `clockAtTick` mixes the two at `clock.ts:86-87`; `advancePhase` walks
  `PHASES` (`:113-130`) (source-verified).

## Suspected seam check (no finding)

The prompt suspected multi-day sleep could skip a phase commit. Source shows it cannot:
`advanceSleepDays` calls `advanceInteractivePhase` per iteration and each phase is committed
(`phase-advance.ts:327-333`, `162-174`). Recorded here as checked-and-clear.

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) Attempt-horizon guard is bypassable with `wake_in_days`

- File/symbol: `src/farmbench/runner/dispatcher.ts:1302-1327` (end_phase horizon guard),
  `:1546-1550` (sleep dispatch), `:827-839` (`clampSleepToHorizon`);
  `src/farmbench/runner/phase-controller.ts:53-70` (`parseSleepRequest`);
  `src/farmbench/runner/phase-advance.ts:313-339` (`advanceSleepDays` loop).
- Why: The horizon guard rejects a plain `end_phase` at evening/night once the absolute day
  reaches the attempt horizon, but it is skipped whenever the args carry `wake_in_days`
  (`dispatcher.ts:1306`). `end_phase { wake_in_days: 1 }` is not a sleep at all
  (`parseSleepRequest` returns null for values <= 1, `phase-controller.ts:57-64`), so it runs the
  normal phase cascade and steps past the horizon. For `wake_in_days >= 2`,
  `clampSleepToHorizon` computes `remaining = horizon - current` and returns
  `wakeInDays: Math.max(1, remaining)` (`dispatcher.ts:836-838`); at the horizon (`remaining = 0`)
  it returns 1, which `advanceSleepDays` treats as a full day (`while (mornings < 1)`,
  `phase-advance.ts:317-339`) rather than the single phase the parser uses for 1. The comment on
  the guard says callers "cannot advance the run past its final absolute day by stepping
  phases"; both paths can.
- Exact fix: reject any `end_phase` at evening/night once `absoluteRunDay >= horizon`
  regardless of `wake_in_days` (the sleep clamp already has nothing left to give), or make
  `clampSleepToHorizon` return `wakeInDays: Math.max(0, remaining)` and treat 0 as "no advance";
  do not let the clamp produce 1 and re-enter the sleep loop with day semantics.
- Positive regression: at the horizon's evening, both plain and `wake_in_days` end_phase calls
  are refused with `LIMIT_REACHED`, and the clock stays at the horizon.
- Negative regression: a `wake_in_days` sleep started before the horizon is still clamped to the
  remaining days and lands exactly on the horizon.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| F01-1 | Confirmed | `dispatcher.ts:1097,1153-1173`; `tools/registry/labor.ts:840-845` (source-verified) |
| F01-2 | Confirmed | `facade.ts:340-342`; `dispatcher.ts:1389-1399`; `phase-advance.ts:317-326` (source-verified) |
| F01-3 | Confirmed | `clock.ts:4,86-87,113-130`; `calendar.ts:21` (source-verified) |
| NEW-01 | New (Low) | `dispatcher.ts:827-839,1302-1327,1546-1550`; `phase-controller.ts:53-70`; `phase-advance.ts:313-339` (source-verified) |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. All claims are source-verified;
runtime was not re-probed (no dispatcher probe authorized).
