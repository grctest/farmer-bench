# Stage 5 — Delayed fidelity

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS with one LOW year-blind edge case..

## What works
- `delayed` filters notices to `notice.day < observation.date.runDay`, empties current-day postings/events and filters alerts with `expiresAtTick <= tick` (`observability.ts` 213–238).
- Runtime probe: notices 100 -> 100 (all dated ≤359 vs runDay 360), postings 0 -> 0, max delayed notice day 359 < 360 — no current-day leak.
- `applyAgentObservability` uses `withoutCurrentDay` (425–443) with `isCurrentDayRecord` (445–460) for arbitrary read data.

## What is broken / missing for an AI agent
- `applyObservability` delayed notices are filtered by `notice.day < runDay` without checking `yearIndex` (216–218). A future-year notice dated earlier in its year could leak, though none did on seed 1.

## How to fix
- Make the notice filter year-aware, mirroring `isCurrentDayRecord`: include only notices with absolute ordinal `< currentYearIndex*365 + runDay`.

## Evidence
- source-verified: `runner/observability.ts#applyObservability` (213–238), `#isCurrentDayRecord`.
- runtime-probed: max delayed notice day 359 vs runDay 360; no leak observed.

## Stage verdict
PASS with one LOW year-blind edge case.
