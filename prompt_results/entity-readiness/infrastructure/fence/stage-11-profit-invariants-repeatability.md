# Stage 11 — Profit, invariants and repeatability (`fence`)

**Verdict: Not verifiable at runtime; technical support partial.** Evidence **source-verified** (structural) only.

**Evidence matrix**: fixed-seed season not executed → Not re-probed. Repeatable state (`registeredYearIndex`, `lastInspectedYearIndex`, `failedYearIndex`, unique ids): Pass (source). Invariants (`assertInfrastructureState`, `assertStateInvariants`): Pass (source). Economics (100,000c registration, 15,000c repair, live theft uplift 0.35): Partial (FEN-06).

**Complete trace**: all stage tools remain callable in later years → year rollover via `clock.ts#advancePhase`; `infrastructureOverdueDays` uses stored year stamps; failure history persists in `failedYearIndex`/`failedDay`; `advanceInfrastructureNight` permits one inspection per year → invariants run at night close and on snapshot reads, bounding ids/due days/condition/cost → status tool still reports the asset in year 2 with repeated due notices within a year (FEN-05) → registration and repair post balanced single entries; NAV uses persisted condition with no year reset. Exact symbols: `assertInfrastructureState`, `assertStateInvariants`, `infrastructureOverdueDays`, `theftNight`, `scoring-nav-helpers.ts`.

**Economics statement**: no fixed-seed 365-day reconciliation of cost against avoided theft/field-access loss was run. Source arithmetic proves the opening asymmetry (FEN-06) and the missing storm leg (FEN-01), but neither generic reference profitability nor one seed establishes fence profitability. Technical and economic results are reported separately.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — mechanics hold, no fixed-seed entity margin exists**. Current authority/authorities: `scoring.ts#computeNav`, `capped service factors`, `no fixed-seed entity margin`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
