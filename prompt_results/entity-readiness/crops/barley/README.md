# Barley (`barley`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The calibrated spring-grain soil gate now matches 4 C (F-BAR-02 resolved); the bale_straw revenue timing, citation drift and malting-band plan discrepancy remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Protein/malting/store paths wired; bale revenue timing and doc drift remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-BAR-04 | High | Open (stage 9,12) | Straw byproduct recognises `other_income` in the bale path |
| F-BAR-01 | Low | Open (stage 3) | Prompt cites crop-quality.ts for barley protein; live owner is crop-nutrients.ts |
| F-BAR-03 | Low | Open (stage 10) | Malting protein-band plan discrepancy cannot be reconciled from plans |
| F-BAR-02 | — | **Resolved since prior audit** | Calibrated spring-grain soil gate was 3 C — closed by `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain:347-353`. |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
