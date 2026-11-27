# Audit: Canola/rapeseed (spring type) (`canola`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - legume-credit exclusion and 0.65 stand are live; legacy optimal planting day is a month early and oilseed grading falls back to grain bands. Economic result: Not verifiable - no dispatcher probe; hive ROI and 1,050 cents/bu realisation not measured.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-canola`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `canola.json`; seed `5.5 lb/ac -> 605,000 planted / 393,250 final seeds per acre`; stand `0.65`.
- GDD: 5 / 30 C, 1,100 C-days, no vernalization; planting Mar 15 - Apr 15 (opt Apr 1-15); final planting day 140; harvest Jul 25 - Aug 15.
- Grain/handling profile: test weight 50 lb/bu (oilseed); ideal 8-9%; safe 8-10%; severe 13%.
- Nutrients/price: N 80 lb/ac; spot 1,050 cents/bu; ceiling 60 bu/ac.
- Flags/programme: pollination_dependent (fs25_boosted), storage_sensitive; specialty programme `canola_oil`.
- Water stress: NO WATER_STRESS_KY entry; waterStressCropIdFor returns undefined (no Ky overlay).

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
| 8 | Harvest timing - right, too early, too late | Partially functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-CAN-01 (High)**: Legacy optimal planting day is about a month before the catalog optimum
- **F-CAN-02 (Medium)**: Legume credit exclusion is correct but Ky drought response is absent
- **F-CAN-03 (Medium)**: Oilseed harvest moisture ceiling uses grain default 15.5%
- **F-CAN-04 (Low)**: Pollination and pounds/bushel settlement not runtime-probed

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
