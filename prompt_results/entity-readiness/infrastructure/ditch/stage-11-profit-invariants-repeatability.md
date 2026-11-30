# Stage 11 — Profit, invariants and repeatability (`ditch`)

Verdict: **Not verifiable at runtime; technical support partial**. Evidence: **source-verified** arithmetic only.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Fixed-seed 365-day run | Not executed (no operator authorization) | Not re-probed |
| Repeatable state | `registeredYearIndex`, `lastInspectedYearIndex`, `failedYearIndex`, unique scheduled/notice ids | Pass (source) |
| Invariants | `assertInfrastructureState`, `assertStateInvariants` | Pass (source) |
| Economics | Registration 100,000c, repair 15,000c, drainage service on tiled fields only | Partial (DIT-06/DIT-07) |

## Complete trace

- **Public tool/action + schema**: all stage tools; no profit-specific tool.
- **Availability predicate**: unchanged across seasons; a second year can be entered via the clock's year rollover (`clock.ts#advancePhase`).
- **Handler**: N/A.
- **Engine mutation**: a second season reuses the same asset record; `infrastructureOverdueDays` uses stored year stamps so the due clock advances across the year boundary; failure history persists in `failedYearIndex`/`failedDay`.
- **Scheduler/Night caller**: Night passes continue into the next year; `advanceInfrastructureNight` guards by `lastInspectedYearIndex === clock.yearIndex`, so one inspection per year is possible.
- **Persisted state/invariants**: `assertStateInvariants` runs at night close and on snapshot reads; the asset inventory is bounded at 100 with unique ids.
- **Observation/alert**: status tool continues to report the asset in year 2; due notices repeat within a year (DIT-05).
- **Ledger/NAV**: registration and repair postings are single balanced entries; NAV bucket uses the persisted condition. No year boundary resets cash/debt.
- **Exact source symbols**: `assertInfrastructureState`, `assertStateInvariants`, `infrastructureOverdueDays`, `clock.ts#advancePhase`, `scoring-nav-helpers.ts`.
- **Evidence class**: source-verified (structural persistence); runtime **not re-probed**.

## Economics statement

A fixed-seed 365-day reconciliation of registration/inspection/repair cost against avoided field-access, storage, housing, power or theft loss was **not** run. Source arithmetic establishes the opening NAV asymmetry (DIT-06) and the missing storm/service legs (DIT-01, DIT-07), but neither generic reference profitability nor one seed establishes ditch profitability. Technical support and economic viability are reported separately as required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — mechanics hold, no fixed-seed entity margin exists**. Current authority/authorities: `scoring.ts#computeNav`, `capped service factors`, `no fixed-seed entity margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
