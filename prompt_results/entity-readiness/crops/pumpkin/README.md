# Audit: Pumpkins (`pumpkin`) entity readiness

**Overall verdict: Partially functional.** Technical support: Partially functional — produce profile, strongest pollination and hand labour are live, but a 12 C soil gate and a contract-as-price-fallback (not hard prerequisite) remain.  Economic result: Not verifiable — no fixed-seed probe; 25,000 lb/ac x 4¢/lb is a stale illustration, not realised revenue.

## Auditor persona and evidence boundary

- Fixed seed `farmbench-crop-audit-pumpkin`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- Source-first audit against current `src/farmbench/**` and `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels used: **source-verified**, **committed-artifact**, **historical**; **runtime-probed** appears only as `NOT RUN` rows.

## Entity facts verified at source

- Catalog `pumpkin`/`Pumpkins`; `CROP_IDS` includes `pumpkin`; `catalog/data/crops/pumpkin.json`.
- Seed 1.5 lb/ac; stand 0.85; GDD 10/32 C, 1,100 C-days, no vernalization.
- Planting May 10-Jun 10 (opt May 15-30); `FINAL_PLANTING_DAYS.pumpkin`=160; harvest Oct 1-20.
- Produce profile: 80-85% ideal holding moisture, 10-13 C at 70-75% RH, 7-14 day holding, chilling injury <10 C; no test weight.
- N 100 lb/ac; base price 4¢/lb; ceiling 25,000 lb/ac; `pollination_effect`=strong (strongest sensitivity); contract-gated.
- Rotation interval 2; `fresh_pumpkin` specialty programme; produce grades immature/chilled/rotted.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil - best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition - good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate - good and bad | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices - best and worst | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar - right, too early, too late | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing - right, too early, too late | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage - ideal conditions, rot by condition, spoilage-to-price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants and repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-PUMP-01 (Medium)**: Soil-temperature gate is 12 C, not the prompt/design 10 C
- **F-PUMP-02 (High)**: CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite
- **F-PUMP-03 (Low)**: Pollination effect is catalog 'strong', not fs25_boosted as the prompt states
- **F-PUMP-04 (Low)**: No runtime proof of hand-harvest labour binding or 7-14 day chilling curve

## Now-fixed items (not counted as current findings)

- The fruit/produce profile is modelled explicitly (80-85% ideal holding moisture, 10-13 C / 70-75% RH, no test weight) rather than falling through a grain profile.
- The strongest pollination response is implemented (under catalog flag 'strong') with a live caller in crop-completion.ts#harvestCompletion.
- `fresh_pumpkin` specialty programme and produce grades immature/chilled/rotted are live.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence boundary.
