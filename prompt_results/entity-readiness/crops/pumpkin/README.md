# Audit: Pumpkins (`pumpkin`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional - hand-harvest, produce grading, cool-holding and strongest hive boost have live callers; contract "gate" is a discount, soil gate is 12 C not 10 C. Economic result: Not verifiable - no dispatcher probe; 25,000 lb x 4 cents/lb is a stale catalogue illustration.

## Auditor persona and evidence boundary

- Fixed seed: `farmbench-crop-audit-pumpkin`; ruleset: `standard`; opening scenario: `standard`; horizon: 365 days (one crop year).
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Runtime: **not re-probed**. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, no live model provider. Source-derived arithmetic can prove an impossibility (e.g. a grade ladder threshold), never dispatcher success.
- Labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit), **historical**.

## Entity facts verified at source

- Catalog: `pumpkin.json`; seed `1.5 lb/ac -> 5,250 planted / 4,462.5 final plants per acre`; stand `0.85`.
- GDD: 10 / 32 C, 1,100 C-days, no vernalization; planting May 10 - Jun 10 (opt May 15-30); final planting day 160; harvest Oct 1 - Oct 20.
- Grain/handling profile: test weight produce - no test weight; ideal 80-85% fruit water; safe 10-13 C, 70-75% RH; severe none (produce).
- Nutrients/price: N 100 lb/ac; spot 4 cents/lb; ceiling 25,000 lb/ac.
- Flags/programme: pollination_dependent (pollination_effect: strongest - "strong"); specialty programme `fresh_pumpkin`.
- Water stress: NO WATER_STRESS_KY entry; no Ky overlay.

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
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Partially functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Top findings

- **F-PUMP-01 (Medium)**: Soil-temperature gate is 12 C, not the prompt/design 10 C
- **F-PUMP-02 (High)**: CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite
- **F-PUMP-03 (Medium)**: Pollination effect is catalog "strong", not fs25_boosted as the prompt states
- **F-PUMP-04 (Low)**: No runtime proof of hand-harvest labour binding or 7-14 day chilling curve

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
