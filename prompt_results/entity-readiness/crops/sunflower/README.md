# Audit: Sunflowers (`sunflower`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — pound-denominated identity, live pollination and Sclerotinia memory, but an oilseed grade-ceiling fallback, absent Ky and corn-centric grade ladder remain.  Economic result: Not verifiable — no fixed-seed dispatcher probe; 2,200 lb/ac x 25¢/lb and paid-hive ROI were not measured.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-sunflower`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `sunflower`/`Sunflowers`; `CROP_IDS` includes `sunflower`; `catalog/data/crops/sunflower.json`.
- Seed 22,000 seeds/ac; stand 0.9; GDD 6.7/38 C, 1,200 C-days, no vernalization.
- Planting May 1-Jun 15 (opt May 10-30); `FINAL_PLANTING_DAYS.sunflower`=165; harvest Oct 1-Nov 10.
- Oilseed profile: 28-32 lb/bu; ideal 8-10%; safe 8-10%; severe/gate 10%; yield 2,200 lb/ac at 25¢/lb.
- N 50 lb/ac; flags row_crop/stubble_crop/pollination_dependent/storage_sensitive; `pollination_effect`=fs25_boosted; programme `sunflower_oil`.
- Shared Sclerotinia with dry_bean via ROTATION_PATHOGEN_HOST_GROUPS; rotation interval 2.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Partially functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Partially functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Partially functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Partially functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-SUN-01 (Medium)**: Oilseed harvest grade ceiling falls back to the grain default
- **F-SUN-02 (Medium)**: No sunflower Ky entry means no ET-deficit drought overlay
- **F-SUN-03 (Medium)**: US No.1 grade unreachable at the 28-32 lb/bu oilseed band
- **F-SUN-04 (Low)**: Pounds-denominated price not runtime-probed

## Now-fixed items (not counted as current findings)

- Pollination is fs25_boosted with live callers (bees.ts#POLLINATION_EFFECT_SENSITIVITY / #canonicalPollinationFactor, crop-completion.ts#harvestCompletion).
- Shared Sclerotinia with dry_bean is explicit in ROTATION_PATHOGEN_HOST_GROUPS with a 2-year interval.
- 28-32 lb/bu oilseed profile and 2,200 lb/ac / 25¢/lb pound units are persisted and settled, not converted to bushels.
- `sunflower_oil` identity-preserved programme resolves to an approved SKU.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
