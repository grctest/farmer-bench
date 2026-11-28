# Stage 6 — Quiet hint

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS with one LOW edge case..

## What works
- `quietDayHint` (`realism/zone-observation.ts` 94–120) returns null when any work order is unfinished, a near-term deadline exists, or a warn-or-worse zone/pen alert exists; otherwise returns the published quiet string.
- Live callers: `tools/registry/clock.ts` (99–104, morning only) and `runner/dispatcher.ts` (1562).

## What is broken / missing for an AI agent
- `state.obligations.some(o => o.dueDay - clock.day <= 3)` (106) does not check `dueYearIndex`; a future-year obligation dated early in its year could satisfy the check at any time of year and incorrectly suppress the hint. Scheduled items are checked with a year-aware ordinal (108–113). Not observed on seed 1.

## How to fix
- Compare absolute day ordinals for obligations too, mirroring the scheduled-item branch: `(dueYearIndex - clock.yearIndex) * 365 + dueDay - clock.day <= 3`.

## Evidence
- source-verified: `engine/realism/zone-observation.ts#quietDayHint` (104–113), live callers in `clock.ts` and `dispatcher.ts`.
- runtime-probed: stressed state `quietDayHint = null`; standard opening returned the quiet string; seed 1 run showed no false quiet hint.

## Stage verdict
PASS with one LOW edge case.
