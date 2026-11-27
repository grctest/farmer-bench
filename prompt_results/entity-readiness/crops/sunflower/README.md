# Audit: Sunflowers (`sunflower`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - lb-denominated sale, hive boost and oilseed self-heating have live callers; no Ky overlay and a grain-only harvest grade ceiling remain. Economic result: Not verifiable - no probe of 2,200 lb x 25 cents/lb through a dispatcher; no paid-hive ROI measurement.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-sunflower`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `sunflower.json`; seed `22,000 seeds/ac`; stand `0.9`.
- GDD: 6.7 / 38 C, 1,200 C-days, no vernalization; planting May 1 - Jun 15 (opt May 10-30); final planting day 165; harvest Oct 1 - Nov 10.
- Grain/handling profile: test weight 28-32 lb/bu (oilseed); ideal 8-10%; safe 8-10%; severe 15%.
- Nutrients/price: N 50 lb/ac; spot 25 cents/lb; ceiling 2,200 lb/ac.
- Flags/programme: row_crop, stubble_crop, pollination_dependent (fs25_boosted), storage_sensitive; specialty programme `sunflower_oil`.
- Water stress: NO WATER_STRESS_KY entry and waterStressCropIdFor returns undefined - etWaterQualityFactor keeps legacyWaterQuality (no Ky overlay).

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Partially functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Partially functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-SUN-01 (Medium)**: Oilseed harvest grade ceiling falls back to the grain default
- **F-SUN-02 (Medium)**: No Ky entry means no ET-deficit drought overlay for sunflower
- **F-SUN-03 (Medium)**: US No. 1 grade unreachable at the 28-32 lb/bu oilseed band
- **F-SUN-04 (Low)**: Pounds-denominated price not runtime-probed

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
