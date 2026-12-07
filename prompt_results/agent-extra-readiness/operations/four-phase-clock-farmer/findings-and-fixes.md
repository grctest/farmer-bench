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

## Suspected seam check (no finding)

The prompt suspected multi-day sleep could skip a phase commit. Source shows it cannot:
`advanceSleepDays` calls `advanceInteractivePhase` per iteration and each phase is committed
(`phase-advance.ts:327-333`, `162-174`). Recorded here as checked-and-clear.
