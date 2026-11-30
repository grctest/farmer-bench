# Sunflowers (`sunflower`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Oilseed moisture bands and an explicit Ky band are now present (F-SUN-01/02 resolved); only the grade-band ceiling and pounds-denominated probe item remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Oilseed profile, pollination and Sclerotinia seams live; top-grade ceiling and runtime proof remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-SUN-03 | Medium | Open (stage 9) | US No.1 grade unreachable at the 28-32 lb/bu oilseed band |
| F-SUN-04 | Low | Open (stage 10) | Pounds-denominated price not runtime-probed |
| F-SUN-01 | — | **Resolved since prior audit** | Oilseed harvest grade used the grain moisture ceiling — closed by `engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813,1840-1841`. |
| F-SUN-02 | — | **Resolved since prior audit** | No sunflower Ky drought overlay — closed by `engine/yield.ts#WATER_STRESS_KY.sunflower:198`. |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
