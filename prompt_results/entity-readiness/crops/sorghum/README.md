# Audit: Sorghum (millet) (`sorghum`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - the drought-hedge claim is implemented, but as an explicit 0.65 Ky entry rather than the prompt's stated missing-entry fallback; grade ladder remains corn-centric. Economic result: Not verifiable - no fixed-seed dispatcher probe; the hot-site vs corn economics thesis was not re-run.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-sorghum`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `sorghum.json`; seed `70,000 seeds/ac`; stand `0.85`.
- GDD: 10 / 38 C, 1,300 C-days, no vernalization; planting May 15 - Jul 5 (opt May 25 - Jun 20); final planting day 170; harvest Sep 15 - Oct 31.
- Grain/handling profile: test weight 56 lb/bu; ideal 13-14%; safe 13-13.5%; severe 18%.
- Nutrients/price: N 100 lb/ac; spot 450 cents/bu; ceiling 110 bu/ac.
- Flags/programme: stubble_crop, storage_sensitive; specialty programme `ip_sorghum`.
- Water stress: sorghum: overall 0.65 (EXPLICIT entry in current source - prompt premise of "no Ky entry" is stale).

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
| 10 | Sale economics by quality grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-SOR-01 (High)**: Prompt premise "no WATER_STRESS_KY entry / generic fallback" is stale
- **F-SOR-02 (Medium)**: US No. 1 grade unreachable at the 56 lb/bu sorghum band
- **F-SOR-03 (Low)**: Jul 5 planting to maturity before frost not runtime-probed
- **F-SOR-04 (Low)**: Advertised stress helpers are advisory without production callers

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
