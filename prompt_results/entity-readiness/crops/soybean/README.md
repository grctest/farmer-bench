# Soybean (`soybean`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The soybean loop (nodulation/N credit, graded sale, storage) is source-live; only the Low `confidence: low` provenance disclosure remains.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Rotation credit, harvest, grading and settled sale are live; magnitudes are provisional provenance. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| SB-03 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |
| Legume N credit / harvest overlay | — | **Resolved since prior audit** | Shared rotation and settlement paths — closed by `engine/crop-completion-harvest.ts#applyHarvestCompletion:573-577`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
