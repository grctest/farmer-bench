# Audit: Barley (spring type) (`barley`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — N-driven protein/malting grading is live and observable, but a 3 C shared spring-grain gate and straw other-income timing remain.  Economic result: Not verifiable — no fixed-seed probe; 95 bu/ac x 450¢/bu and the malting premium are references, not realised profit.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-barley`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `barley`/`Barley (spring type)`; `CROP_IDS` includes `barley`; `catalog/data/crops/barley.json`.
- Seed 90 lb/ac (provenance fs25_reference); stand 0.85; GDD 4/28 C, 1,100 C-days, no vernalization.
- Planting Mar 20-Apr 25 (opt Mar 25-Apr 10); `FINAL_PLANTING_DAYS.barley`=125; harvest Jul 5-Aug 10.
- Grain profile: 48 lb/bu; ideal 12.5-13%; safe 12-13%; severe/gate 13.5%.
- N 80 lb/ac; feed bid 450¢/bu; ceiling 95 bu/ac; flags stubble_crop/storage_sensitive/straw_yielding; programme `malting_barley`.
- `maltingBarleyQuality` grades malting only at protein 9-12.5%, moisture <=13.5%, germination >=95%, quality >=0.75; DON rejects; `barleyProteinPctFromNitrogen` lives in crop-nutrients.ts.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-BAR-01 (Low)**: Prompt cites barleyProteinPctFromNitrogen in crop-quality.ts; the live symbol is in crop-nutrients.ts
- **F-BAR-02 (Medium)**: Calibrated spring-grain gate is 3 C, not the published 4 C
- **F-BAR-03 (Low)**: Malting band source/plan discrepancy not reconciled from plans (out of scope)
- **F-BAR-04 (High)**: Straw byproduct posts other_income at harvest

## Now-fixed items (not counted as current findings)

- Nitrogen-driven protein is wired: barleyProteinPctFromNitrogen lives in crop-nutrients.ts and maltingBarleyQuality grades malting vs feed in crop-completion.ts.
- The 48 lb/bu profile, malting_barley programme, stubble/straw/mulch flags and protein projection in observation are all live.
- Fusarium/DON rejection blocks the malting price (crop-completion.ts#harvestCompletion).

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
