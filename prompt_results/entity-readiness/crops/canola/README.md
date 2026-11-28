# Audit: Canola/rapeseed (spring type) (`canola`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — identity, low stand and the explicitly absent legume credit are live, but a legacy slope optimum, absent Ky and oilseed grade-ceiling fallback remain.  Economic result: Not verifiable — no fixed-seed probe; 1,050¢/bu, 60 bu/ac and paid-hive ROI were not measured.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-canola`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `canola`/`Canola/rapeseed (spring type)`; `CROP_IDS` includes `canola`; `catalog/data/crops/canola.json`.
- Seed 5.5 lb/ac; stand 0.65; GDD 5/30 C, 1,100 C-days, no vernalization (spring type).
- Planting Mar 15-Apr 15 (opt Apr 1-15); `FINAL_PLANTING_DAYS.canola`=140; harvest Jul 25-Aug 15.
- Oilseed profile: 50 lb/bu; ideal 8-9%; safe 8-10%; severe/gate 10%; ceiling 60 bu/ac at 1,050¢/bu.
- N 80 lb/ac with NO legume credit; flags pollination_dependent/storage_sensitive; `pollination_effect`=fs25_boosted; programme `canola_oil`.
- Legume N and +2% quality credit explicitly excluded for canola; rotation interval 2.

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
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-CAN-01 (High)**: Legacy optimal planting day is about a month before the catalog optimum
- **F-CAN-02 (Medium)**: Legume-credit exclusion correct but Ky drought response absent
- **F-CAN-03 (Medium)**: Oilseed harvest moisture ceiling uses grain default 15.5%
- **F-CAN-04 (Low)**: Pollination and pounds/bushel settlement not runtime-probed

## Now-fixed items (not counted as current findings)

- The negative legume-credit claim is now explicitly enforced (crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS and crop-nutrients.ts gating), not a broad oilseed match.
- 0.65 stand fraction and 50 lb/bu oilseed profile are live (crops/canola.json, grain-handling.json).
- fs25_boosted pollination has live callers (bees.ts#canonicalPollinationFactor, crop-completion.ts#harvestCompletion).
- `canola_oil` identity-preserved programme resolves to an approved SKU with its own quality gates.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
