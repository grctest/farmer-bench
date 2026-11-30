# Corn (field) (`corn`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The corn loop is source-live end to end. The advisory-only legacy stress-helper gap is resolved by the new diagnostics path; only the Low `confidence: low` provenance disclosure remains.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Catalog/soil/water/nutrient/weather/work-order/harvest/grading/storage/settlement paths are live; published magnitudes carry provisional provenance. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CR-08 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance |
| CR-01 | — | **Resolved since prior audit** | `storage_sensitive` flag ignored by engine mirror — closed by `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`. |
| CR-03 | — | **Resolved since prior audit** | Legacy stress helpers advisory-only — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |
| Caller-controlled pricing / seed charging / mulch / grain profile | — | **Resolved since prior audit** | Shared remediation items — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
