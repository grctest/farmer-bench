# Audit: Dry beans (`dry-bean`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - Sclerotinia host memory, 40 lb N and 15% storage gate are live; the advertised 35 C drying-air ceiling is documentation-only. Economic result: Not verifiable - no dispatcher probe; 2,000 lb x 35 cents/lb is a stale illustration.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-dry-bean`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `dry_bean.json`; seed `105,000 seeds/ac`; stand `0.875`.
- GDD: 10 / 30 C, 1,100 C-days, no vernalization; planting May 15 - Jun 20 (opt May 25 - Jun 5); final planting day 170; harvest Sep 20 - Oct 20.
- Grain/handling profile: test weight 60 lb/bu; ideal 15-16%; safe 15%; severe 22%.
- Nutrients/price: N 40 lb/ac; spot 35 cents/lb; ceiling 2,000 lb/ac.
- Flags/programme: storage_sensitive; specialty programme `(no SPECIALTY_PROGRAMME_TERMS entry)`.
- Water stress: dry_bean: overall 0.9, pod_fill 1.15 (stage key "pod_fill" vs catalog peak "pod set").

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Partially functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Partially functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-BEAN-01 (High)**: Advertised 35 C drying-air ceiling has no live enforcement
- **F-BEAN-02 (Medium)**: Sclerotinia memory is live but the Ky stage key does not match the catalog peak
- **F-BEAN-03 (Medium)**: No specialty programme entry despite contracted food-grade claim
- **F-BEAN-04 (Low)**: Storage-sensitive branch and 22% gate not runtime-probed

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
