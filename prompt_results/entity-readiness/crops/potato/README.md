# Audit: Potatoes (`potato`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - crop-scoped machines, blight/cure grades and mandatory plow are live; contract "gate" is a discount and cure temperature bands disagree. Economic result: Not verifiable - no dispatcher probe; 550 cwt x 1,200 cents/cwt is a paper contract estimate.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-potato`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `potato.json`; seed `2,200 lb/ac seed pieces (3,733 seed pieces/ha); final stand null`; stand `null (seed pieces)`.
- GDD: 7.2 / 29 C, 1,350 C-days, no vernalization; planting Mar 25 - May 5 (opt Apr 5-25); final planting day 140; harvest Aug 15 - Oct 15.
- Grain/handling profile: test weight root crop - no test weight; ideal 75-80% tuber water; safe 4-10 C, 90-95% RH; severe none (root).
- Nutrients/price: N 200 lb/ac; spot 1,200 cents/cwt contract estimate; ceiling 550 cwt/ac.
- Flags/programme: root_crop, row_crop, pollination_dependent (fs25_boosted), CONTRACT_GATED_CROPS, SPECIALTY_CROP_IDS; specialty programme `ware_potato`.
- Water stress: potato: overall 1.1, tuber_initiation_bulking 1.25.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Partially functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-POT-01 (High)**: CONTRACT_GATED_CROPS is a price fallback, not a hard prerequisite
- **F-POT-02 (Medium)**: Cure temperature bands disagree across catalog, prompt and implementation
- **F-POT-03 (Medium)**: Pollination flag fs25_boosted is live but agronomically vestigial for a tuber crop
- **F-POT-04 (Low)**: Crop-scoped machine and mandatory-plow gates not runtime-probed

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
