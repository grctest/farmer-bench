# Oats (`oats`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The calibrated spring-grain soil gate now matches the published 4 C (F-OAT-02 resolved) and the legacy stress-helper gap is resolved by the diagnostics path; straw revenue, oat grade-band and provenance gaps remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Grain loop wired; bale_straw revenue timing and low test-weight grade ceiling remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-OAT-01 | High | Open (stage 9,12) | Straw byproduct still recognises `other_income` in the bale path |
| F-OAT-03 | Medium | Open (stage 9) | US No.1 grade unreachable for the 32 lb/bu oat band |
| F-OAT-02 | — | **Resolved since prior audit** | Calibrated spring-grain soil gate was 3 C — closed by `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain:347-353`. |
| F-OAT-04 / advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
