# Audit: Dry beans (`dry_bean`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — live rotation/Sclerotinia and now-enforced 35 C drying ceiling; a Ky stage-label mismatch and missing specialty programme remain.  Economic result: Not verifiable — no fixed-seed probe; 2,000 lb/ac x 35¢/lb is a stale illustration, not realised revenue.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-dry-bean`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `dry_bean`/`Dry beans`; `CROP_IDS` includes `dry_bean`; `catalog/data/crops/dry_bean.json`.
- Seed 105,000 seeds/ac; stand 0.875; GDD 10/30 C, 1,100 C-days, no vernalization.
- Planting May 15-Jun 20 (opt May 25-Jun 5); `FINAL_PLANTING_DAYS.dry_bean`=170; harvest Sep 20-Oct 20.
- Grain profile: 60 lb/bu; ideal 15-16%; safe 15%; severe 18%; drying air <=35 C; harvest 16-22%.
- N 40 lb/ac; base price 35¢/lb; ceiling 2,000 lb/ac; flag storage_sensitive.
- Shared Sclerotinia with sunflower; rotation interval 3; `WATER_STRESS_KY.dry_bean`={overall 0.9, pod_fill 1.15}.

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
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (3)

- **F-BEAN-02 (Low)**: Sclerotinia memory is live but the Ky stage key does not match the catalog peak
- **F-BEAN-03 (Medium)**: No specialty programme entry despite contract-gated membership
- **F-BEAN-04 (Low)**: Storage-sensitive branch and 18% gate not runtime-probed

## Now-fixed items (not counted as current findings)

- **F-BEAN-01 — RESOLVED**: Advertised 35 C drying-air ceiling has no live enforcement — RESOLVED
- The 35 C drying-air ceiling is NOW enforced via drying.ts#MAX_DRYING_AIR_TEMP_C / #heatDamageShare / #dryingHeatDamageApplies with live callers in tools/registry/storage.ts (previous High finding F-BEAN-01 resolved).
- Shared Sclerotinia pressure with sunflower is explicit in ROTATION_PATHOGEN_HOST_GROUPS with a 3-year dry-bean interval.
- The 60 lb/bu grain profile, 15% safe moisture and storage_sensitive branch are live.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
