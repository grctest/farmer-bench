# Corn (early hybrid) — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional** (core hybrid loop complete; alias/frost-escape disclosure gaps remain). Economic viability: **Not verifiable**.

Source-first re-audit of the single `corn_early` crop against current `src/` and `lat.md/`. Every claimed gap was re-derived. This re-run found the High storage-sensitivity finding is **resolved** (the mirror now includes `corn_early` and catalog loading enforces it). No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Catalog identity, 1,250 GDD / −8-day / 195 bu/ac tradeoff, aliased corn grain-handling, work orders, grading, Night rot and settled sale are live; but the hybrid inherits full-season corn planting slopes, carries a provisional RMA profile that contradicts the "non-RMA" claim, and does not publish the maturity advantage as an 8 RM-day field. |
| Economic viability | Not verifiable | No fixed-seed 365-day `corn_early` season A/B versus full-season corn was run. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CE-02 | Medium | Open (stages 1, 6) | Early hybrid inherits full-season corn planting slopes instead of its own earlier optimum. |
| CE-03 | Medium | Open (stage 6, 12) | Provisional RMA profile contradicts the prompt's "explicitly non-RMA" claim. |
| CE-04 | Low | Open (stage 1) | −8-day maturity claim is a 175 GDD-day catalog delta, not an RM-day field. |
| CE-05 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance. |
| CE-01 | High | **Now-fixed** (stage 11) | `storage_sensitive` flag now mirrored for `corn_early` and enforced by catalog validation. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`.

See `findings-and-fixes.md` and `verification.md` for full evidence.
