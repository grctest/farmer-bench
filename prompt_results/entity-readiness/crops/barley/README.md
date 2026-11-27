# Audit: Barley (spring type) (`barley`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - malting protein spec and DON rejection are live; stale symbol citation, 3 C gate drift and corn-centric grade ladder remain. Economic result: Not verifiable - no probe of malting premium vs feed fallback.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-barley`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `barley.json`; seed `90 lb/ac (provenance fs25_reference)`; stand `0.85`.
- GDD: 4 / 28 C, 1,100 C-days, no vernalization; planting Mar 20 - Apr 25 (opt Mar 25 - Apr 10); final planting day 125; harvest Jul 5 - Aug 10.
- Grain/handling profile: test weight 48 lb/bu; ideal 12.5-13%; safe 12-13%; severe 15%.
- Nutrients/price: N 80 lb/ac; spot 450 cents/bu feed bid reference; ceiling 95 bu/ac.
- Flags/programme: stubble_crop, storage_sensitive, straw_yielding; specialty programme `malting_barley`.
- Water stress: small_grain: boot_anthesis 1.3.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Partially functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-BAR-01 (Low)**: Prompt cites barleyProteinPctFromNitrogen in crop-quality.ts; the live symbol is in crop-nutrients.ts
- **F-BAR-02 (Medium)**: Calibrated spring-grain gate is 3 C, not the published 4 C
- **F-BAR-03 (Medium)**: Malting band source/plan discrepancy not reconciled from plans (out of scope)
- **F-BAR-04 (High)**: Straw byproduct posts other_income at harvest

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
