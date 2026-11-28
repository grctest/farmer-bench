# Findings and fixes — phase-wake-farmer

**Lens:** Does multi-day sleep wake only for configured critical alerts?
**Verdict:** PASS with one Low edge case.
**Finding count:** 1 open (1 Low)
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.

## F1 (Low) — quietDayHint obligation check ignores dueYearIndex

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (104–113) tests `state.obligations.some(o => o.dueDay - state.clock.day <= 3)` without comparing years, while the adjacent `state.scheduled` branch uses a year-aware ordinal. A next-year obligation with a low day number could suppress the quiet hint for most of the current year. Not observed in the `--seed 1` run.

**Fix:** Use the same absolute-ordinal comparison as the scheduled branch: `(o.dueYearIndex ?? clock.yearIndex) * 365 + o.dueDay - (clock.yearIndex * 365 + clock.day) <= 3`.

**Evidence:** source-verified (`engine/realism/zone-observation.ts#quietDayHint`) with runtime-probed negative result on seed 1.

## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "wake helper published but never consulted" — resolved: `advanceSleepDays` consults `shouldWakeEarlyForAlerts(criticalWakeAlerts(...))` at sleep entry and each morning (`phase-advance.ts` 282, 324).
- Stale finding "quiet hint claims quiet despite warn alerts" — resolved: `quietDayHint` checks warn-or-worse zone alerts (115–118) and is consumed by `clock.ts` and `dispatcher.ts`.
- Stale finding "interrupt modes not implemented" — resolved: `critical`/`none` handled in `shouldWakeEarlyForAlerts` and the clock preview; single-phase sleeps unchanged.
- Stale finding "zone wake helpers have no live caller" — resolved: multiple live callers verified (phase-advance, clock, dispatcher, phase-controller).

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
