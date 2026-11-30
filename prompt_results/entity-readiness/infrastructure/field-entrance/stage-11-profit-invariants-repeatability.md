# Stage 11 — Profit, invariants and repeatability (`field_entrance`)

**Verdict: Not verifiable at runtime; technical support partial.** Evidence **source-verified** (structural) only.

**Evidence matrix**: fixed-seed season not executed → Not re-probed. Repeatable state (`registeredYearIndex`, `lastInspectedYearIndex`, `failedYearIndex`, unique ids): Pass (source). Invariants (`assertInfrastructureState`, `assertStateInvariants`): Pass (source). Economics (100,000c registration, 15,000c repair, tiled-only derate): Partial (FENT-06/07).

**Complete trace**: all stage tools remain callable in later years → year rollover via `clock.ts#advancePhase`; `infrastructureOverdueDays` uses stored year stamps; failure history persists in `failedYearIndex`/`failedDay`; `advanceInfrastructureNight` permits one inspection per year → invariants run at night close and on snapshot reads, bounding ids/due days/condition/cost → status tool still reports the asset in year 2 with repeated due notices within a year (FENT-05) → registration and repair post balanced single entries; NAV uses persisted condition with no year reset. Exact symbols: `assertInfrastructureState`, `assertStateInvariants`, `infrastructureOverdueDays`, `scoring-nav-helpers.ts`.

**Economics statement**: no fixed-seed 365-day reconciliation of cost against avoided loss was run. Source arithmetic proves the opening asymmetry (FENT-06) and missing storm/drainage legs (FENT-01/07), but neither generic reference profitability nor one seed establishes field-entrance profitability. Technical and economic results are reported separately.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — mechanics hold, no fixed-seed entity margin exists**. Current authority/authorities: `scoring.ts#computeNav`, `capped service factors`, `no fixed-seed entity margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
