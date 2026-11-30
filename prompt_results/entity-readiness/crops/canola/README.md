# Canola (`canola`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Three prior canola findings are resolved in current source (correct optimal day, explicit Ky band, oilseed moisture bands). Only the runtime-proof Low item remains.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Corrected slope, Ky band and oilseed grade handling are live; only runtime proof of hive ROI is absent. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-CAN-04 | Low | Open (stage 10) | Pollination and pounds/bushel settlement not runtime-probed |
| F-CAN-01 | — | **Resolved since prior audit** | Legacy optimal planting day preceded the catalog optimum — closed by `engine/timing-curves.ts#PLANTING_SLOPES.canola:84-90`. |
| F-CAN-02 | — | **Resolved since prior audit** | No canola Ky drought overlay — closed by `engine/yield.ts#WATER_STRESS_KY.canola:197`. |
| F-CAN-03 | — | **Resolved since prior audit** | Oilseed harvest moisture used the grain default — closed by `engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813,1840-1841`. |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
