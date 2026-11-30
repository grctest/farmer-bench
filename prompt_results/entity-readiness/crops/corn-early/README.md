# Corn early hybrid (`corn_early`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The early hybrid now has its own planting slope table (CE-02 resolved), but a provisional RMA alias profile, a GDD-vs-RM maturity disclosure and low-confidence provenance remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Distinct slope/optimum and live crop/settlement paths; RMA-alias and maturity/provenance disclosure gaps remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CE-03 | Medium | Open (stage 6,12) | Provisional RMA profile contradicts the 'non-RMA' claim |
| CE-04 | Low | Open (stage 1) | −8-day maturity claim is a catalog GDD delta, not an RM-day field |
| CE-05 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance |
| CE-01 | — | **Resolved since prior audit** | `storage_sensitive` flag ignored by engine mirror — closed by `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`. |
| CE-02 | — | **Resolved since prior audit** | Hybrid inherited full-season corn planting slopes — closed by `engine/timing-curves.ts#PLANTING_SLOPES.corn_early:44-49`. |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
