# Audit: Potatoes (`potato`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — crop-scoped machines, cure/storability and blight are live, but a 12 C/13-16 C cure-band disagreement, a vestigial pollination seam and contract-as-price-fallback remain.  Economic result: Not verifiable — no fixed-seed probe; 550 cwt/ac x 1,200¢/cwt is a large paper gross, not realised revenue.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-potato`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `potato`/`Potatoes`; `CROP_IDS` includes `potato`; `catalog/data/crops/potato.json`.
- Seed 2,200 lb/ac (3,733 seed pieces/ha); stand null; GDD 7.2/29 C, 1,350 C-days, no vernalization.
- Planting Mar 25-May 5 (opt Apr 5-25); `FINAL_PLANTING_DAYS.potato`=140; harvest Aug 15-Oct 15.
- Root/tuber profile: 75-80% tuber water, no test weight, 4-10 C / 90-95% RH holding, 10-14 day cure, 7-14 day peak holding.
- N 200 lb/ac (highest); contract estimate 1,200¢/cwt; ceiling 550 cwt/ac; flags root_crop/row_crop/pollination_dependent; contract-gated + SPECIALTY_CROP_IDS; programme `ware_potato`.
- Crop-scoped `potato_planter_4row`/`potato_harvester_2row`; mandatory plow after potato; potatoBlightPressure/potatoCureOutcome storability 0.45-0.95, 1-12% loss per 30 days.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Partially functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Partially functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Partially functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-POT-01 (High)**: CONTRACT_GATED_CROPS is a price fallback, not a hard prerequisite
- **F-POT-02 (Medium)**: Cure temperature bands disagree across catalog, prompt and implementation
- **F-POT-03 (Medium)**: Pollination flag fs25_boosted is live but agronomically vestigial for a tuber crop
- **F-POT-04 (Low)**: Crop-scoped machine and mandatory-plow gates not runtime-probed

## Now-fixed items (not counted as current findings)

- Crop-scoped potato_planter_4row / potato_harvester_2row and mandatory plow are registered in scheduler/machine-capability.ts#headerCoversCrop and crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS.
- potatoBlightPressure, potatoCureOutcome and advanceStoredCropQuality persist storability 0.45-0.95 with 1-12% loss per 30 days into graded lots.
- `ware_potato` specialty programme resolves with cure/identity/grade gates; cwt units and a root profile with no test weight are live.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
