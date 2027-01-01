---
lat:
  require-code-mention: true
---
# Scoring unit tests

Unit tests for NAV scoring and rankability rules.

## bankruptcy is authoritative for the terminal basis

Verifies bankruptcy is authoritative for the terminal basis: explicit completed outcome cannot select holding NAV when bankrupt; snapshot reports forced NAV with a forced basis when bankrupt.

Covers [[tests/unit/scoring/nav-basis.test.ts]] with 5 tests.

[[src/farmbench/engine/scoring.ts#scoreFarmRun]] deliberately overrides a caller-supplied `'completed'` with `bankrupt` when [[src/farmbench/engine/scoring.ts#bankruptcyReason]] fires, selecting the forced-liquidation basis from [[src/farmbench/engine/liquidation-haircuts.ts#FORCED_LIQUIDATION_HAIRCUTS]] for both `terminal.total` and `profitCents`; without that gate an agent could claim holding NAV while defaulted. [[src/farmbench/engine/facade.ts#snapshot]] and [[src/farmbench/engine/observe.ts#buildObservation]] must report the same forced basis, and [[src/farmbench/engine/state/nav.ts#assessNavAcrossStates]] must agree, so no surface can disagree on the same terminal state. The completed-season case runs [[src/farmbench/season/manager.ts#commitSeasonSeedSet]], [[src/farmbench/season/manager.ts#planSeasonAttempts]] and [[src/farmbench/season/orchestration.ts#orchestrateSeason]] with [[src/farmbench/providers/scripted.ts#ScriptedProvider]], pinning that a clean attempt keeps `navBasis: 'holding'` and stays rankable while a bankrupt one is forced. See [[scoring#NAV and outcomes]] and [[scoring#Rankability and validity gates]].

## yesterday filters are year-aware

Verifies yesterday filters are year-aware: last-year notices do not resurface as yesterday; paused orders match on day and year.

Covers [[tests/unit/scoring/observation-determinism.test.ts]] with 2 tests.

[[src/farmbench/engine/observe.ts#buildObservation]] delegates its `yesterday` view to [[src/farmbench/engine/observe-alerts.ts#previousDayResult]], which derives the prior calendar date from an absolute day (`yearIndex * 365 + day - 1`). A year-0 notice or a work order paused on day 200 of year 0 must not reappear as "yesterday" on day 201 of year 1 — the cross-year leakage this test prevents. The paused-order path in [[src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder]] records a year index, and the filter matches both `pausedDay` and `pausedYearIndex`; ignoring either would resurface stale work. See [[simulation#Absolute day and horizons]] and [[tools#Observations]].

## ordering is code-unit based, not locale-sensitive

Verifies ordering is code-unit based, not locale-sensitive: mixed-case ids sort by UTF-16 code units.

Covers [[tests/unit/scoring/observation-determinism.test.ts]] with 1 test.

[[src/farmbench/core/canonical.ts#compareCodeUnits]] is the comparator used wherever ids feed hashes, prompts or transcripts, and it must sort by UTF-16 code units (`['aa','aB']` → `['aB','aa']`, `'Z-10' < 'z-2'`). A locale-aware `localeCompare` would order these differently on different hosts, producing hash drift and non-reproducible leaderboards. See [[core-primitives#Random draws and canonical hashing]] and [[design-decisions#Design decisions#Hash order]].
