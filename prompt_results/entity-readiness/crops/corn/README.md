# Corn (field) — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional** (core crop loop complete; two Low disclosure/advisory items remain). Economic viability: **Not verifiable**.

Source-first re-audit of the single `corn` crop against current `src/` and `lat.md/`. Every claimed gap was re-derived. This re-run found that the High storage-sensitivity finding is **resolved**: the engine mirror now includes corn and catalog loading enforces the flag. The remaining findings are Low. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Catalog, soil/water/nutrient/weather math, work orders, harvest grading, storage rot and settled sale are all live and wired; two Low items remain (advisory-only legacy helpers, low-confidence provenance). |
| Economic viability | Not verifiable | No fixed-seed 365-day corn-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CR-03 | Low | Open (stages 4, 8) | Legacy `waterStressFactor` and `lodgingLossFactor` are advisory-only with no live settlement caller. |
| CR-08 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance. |
| CR-01 | High | **Now-fixed** (stage 11) | `storage_sensitive` flag now mirrored for corn and enforced by catalog validation. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`.

See `findings-and-fixes.md` and `verification.md` for full evidence.
