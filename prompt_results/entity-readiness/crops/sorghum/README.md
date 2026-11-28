# Audit: Sorghum (millet) (`sorghum`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — live identity, drought-hedge Ky, harvest and settlement paths; a corn-centric grade ladder and advisory helpers remain.  Economic result: Not verifiable — no fixed-seed 365-day dispatcher probe; 450¢/bu x 110 bu/ac is a reference, not realised profit, and the hot/dry-site comparison was not probed.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-sorghum`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `sorghum`/`Sorghum (millet)`; `CROP_IDS` includes `sorghum`; `catalog/data/crops/sorghum.json`.
- Seed 70,000 seeds/ac; stand 0.85; GDD 10/38 C, 1,300 C-days, no vernalization.
- Planting May 15-Jul 5 (opt May 25-Jun 20); `FINAL_PLANTING_DAYS.sorghum`=170; harvest Sep 15-Oct 31.
- Grain profile: test weight 56 lb/bu (calibrated grade rule); ideal 13-14%; safe 13-13.5%; severe/gate 14%.
- N 100 lb/ac; spot 450¢/bu; ceiling 110 bu/ac; flags stubble_crop/storage_sensitive.
- Water stress: `WATER_STRESS_KY.sorghum`={overall 0.65}, explicitly shallower than corn (1.3/1.5); `waterStressStageFor('sorghum',*)`->overall.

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
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (3)

- **F-SOR-02 (Medium)**: US No.1 grade unreachable at the 56 lb/bu sorghum band
- **F-SOR-03 (Low)**: Jul 5 planting to maturity before frost not runtime-probed
- **F-SOR-04 (Low)**: Advertised stress helpers are advisory without production callers

## Now-fixed items (not counted as current findings)

- **F-SOR-01 — RESOLVED**: Prompt premise 'no WATER_STRESS_KY entry / generic fallback' is stale — RESOLVED
- The prompt's 'no WATER_STRESS_KY entry / generic fallback' premise is resolved by an explicit shallow sorghum Ky (yield.ts#WATER_STRESS_KY.sorghum={overall:0.65}).
- Sorghum grain-handling profile (56 lb/bu calibrated band, 13-14% ideal, 13-13.5% safe) is present and clamped in grainTestWeightBand.
- Header scope for sorghum is explicitly covered by the corn header (scheduler/machine-capability.ts#headerCoversCrop).

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
