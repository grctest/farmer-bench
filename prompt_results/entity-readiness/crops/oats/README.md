# Audit: Oats (`oats`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - live catalog, stand, harvest, storage and settlement paths; a soil-gate threshold drift and a corn-centric grade ladder remain. Economic result: Not verifiable - no fixed-seed 365-day dispatcher probe run; catalog 400 cents/bu x 90 bu/ac is a reference, not realised profit.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-oats`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `oats.json`; seed `2.5 bu/ac -> 1,240,000 planted / 1,054,000 final seeds per acre`; stand `0.85`.
- GDD: 4.4 / 29 C, 1,100 C-days, no vernalization; planting Mar 20 - Apr 25 (opt Apr 1-15); final planting day 120; harvest Jul 5 - Jul 25.
- Grain/handling profile: test weight 32 lb/bu; ideal 12.5-13%; safe 12-13%; severe 16%.
- Nutrients/price: N 60 lb/ac; spot 400 cents/bu; ceiling 90 bu/ac.
- Flags/programme: stubble_crop, storage_sensitive, straw_yielding; specialty programme `food_grade_oats`.
- Water stress: small_grain: overall 1.0, boot_anthesis 1.3.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Partially functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Partially functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-OAT-01 (High)**: Straw byproduct recognises other_income at harvest with no buyer
- **F-OAT-02 (Medium)**: Calibrated spring-grain soil gate is 3 C, not the catalog 4.4 C base or legacy 4 C
- **F-OAT-03 (Medium)**: US No. 1 grade unreachable for a 32 lb/bu grain
- **F-OAT-04 (Low)**: Advertised stress helpers are advisory without production callers

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
