# Audit: Oats (`oats`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — live catalog, stand, harvest, storage and settlement paths, but a 3 C shared spring-grain soil gate, a corn-centric grade ladder and straw other-income timing remain.  Economic result: Not verifiable — no fixed-seed 365-day dispatcher probe; catalog 400¢/bu x 90 bu/ac is a reference, not realised profit.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-oats`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `oats`/`Oats`; `CROP_IDS` includes `oats` (`catalog/schemas.ts#CROP_IDS`); `catalog/data/crops/oats.json`.
- Seed 2.5 bu/ac; `seed-populations.ts#seedPopulationForCrop` bridges bu/ac via `core/units.ts#BUSHEL_WEIGHT_POUNDS` (oats 32 lb/bu) and 15,500 seeds/lb -> 1,240,000 planted / 1,054,000 final at stand 0.85.
- GDD 4.4/29 C, 1,100 C-days, no vernalization; planting Mar 20-Apr 25 (opt Apr 1-15); `FINAL_PLANTING_DAYS.oats`=120; harvest Jul 5-25.
- Grain profile: test weight 32 lb/bu; ideal 12.5-13%; safe 12-13%; severe/gate 13% (`catalog/data/grain-handling.json`).
- N 60 lb/ac; spot 400¢/bu; ceiling 90 bu/ac; flags stubble_crop/storage_sensitive/straw_yielding; programme `food_grade_oats`.
- Water stress: `WATER_STRESS_KY.small_grain`={overall 1.0, boot_anthesis 1.3}; `waterStressCropIdFor('oats')`->small_grain.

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

## Current findings (4)

- **F-OAT-01 (High)**: Straw byproduct recognises other_income at harvest with no buyer
- **F-OAT-02 (Medium)**: Calibrated spring-grain soil gate is 3 C, not the 4.4 C catalog base
- **F-OAT-03 (Medium)**: US No.1 grade unreachable for the 32 lb/bu oat band
- **F-OAT-04 (Low)**: Advertised stress helpers are advisory without production callers

## Now-fixed items (not counted as current findings)

- The 2.5 bu/ac seed rate is converted at 32 lb/bu rather than a per-seed default (catalog/seed-populations.ts#SEED_BUSHEL_CROP.oats + core/units.ts#BUSHEL_WEIGHT_POUNDS).
- Oat grain-handling profile (32 lb/bu, 12.5-13% ideal, 12-13% safe) is present instead of a generic 56/60 lb/bu default.
- small_grain water-stress Ky is explicit and consumed (yield.ts#WATER_STRESS_KY.small_grain boot_anthesis 1.3).
- `food_grade_oats` resolves to an approved SKU in specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
