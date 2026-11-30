# Sorghum (`sorghum`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The explicit shallow Ky band is present (F-SOR-01 resolved) and the legacy stress-helper gap is resolved by the diagnostics path; the grade-band and probe-only gaps remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Crop loop wired with explicit Ky; grade ceiling and runtime proof remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-SOR-02 | Medium | Open (stage 9) | US No.1 grade unreachable at the 56 lb/bu sorghum band |
| F-SOR-03 | Low | Open (stage 6,8) | Jul 5 planting to maturity before frost not runtime-probed |
| F-SOR-01 | — | **Resolved since prior audit** | Prompt premise 'no WATER_STRESS_KY entry' was stale — closed by `engine/yield.ts#WATER_STRESS_KY.sorghum:202`. |
| F-SOR-04 / advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
