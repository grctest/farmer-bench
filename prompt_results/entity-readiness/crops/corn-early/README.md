# Corn early hybrid (`corn_early`, "Corn (early hybrid)") - individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-02-corn-early.md`
Rules: `prompt_results/_rerun/RULES.md` (source-only, no full test suite, no runtime probe).
Evidence base: **source-only**. No fixed-seed season was run; no dispatcher probe; no live model provider.
Run configuration if one is later executed: seed 1, ruleset `realism_v1`, opening scenario with one owned field, horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** `corn_early` is a distinct catalog crop (GDD 10/30, 1,250 C-days, 195 bu/ac ceiling, 150 lb/ac N reference, earlier planting and harvest windows) with its own calibrated planting window, a distinct `corn_early_95rm` SKU (-8 maturity offset, 96% yield, 55% disease, -4% seed premium) and correct aliases to `corn` for seed bushel weight, water-stress Ky, grain handling and stress weights. The shared corn-field gaps apply: green snap is dead (CE-01), and several helpers are duplicated or unwired (CE-02, CE-04, CE-06..CE-09). One hybrid-specific drift: a provisional RMA insurance profile exists for a crop described as non-RMA (CE-03).
- **Economic result: not established.** No fixed-seed `corn_early` year was run. The central thesis - a shorter, frost-flexible crop with a 195 bu/ac ceiling, 96% yield and 55% disease rating earns its place only where frost escape matters - cannot be proven by source; the mechanics that would express it (1,250 GDD target, earlier predicted flowering, earlier harvest window) are present, but the frost benefit versus full-season corn depends on weather only a run can supply.

Findings: 9 active (0 Critical, 0 High, 1 Medium, 8 Low) - see [findings-and-fixes.md](findings-and-fixes.md).
Method and limitations: [verification.md](verification.md).

## Stage documents

| Stage | Document |
|---|---|
| 1. Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2. Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3. Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4. Weather and climate | [stage-04-weather-climate.md](stage-04-weather-climate.md) |
| 5. Management practices | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6. Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7. Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) |
| 8. Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9. Harvest execution and grading | [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md) |
| 10. Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11. Storage | [stage-11-storage.md](stage-11-storage.md) |
| 12. Unsellable and failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) |
| 13. Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Key entry points

- Catalog - `src/farmbench/catalog/data/crops/corn_early.json` (1,250 GDD, 195 bu/ac, planting Apr 10-May 25 / optimum Apr 15-May 5, harvest Sep 5-Oct 15, N reference 150)
- Variety - `src/farmbench/engine/varieties.ts#VARIETIES` (`corn_early_95rm`) and `src/farmbench/catalog/data/varieties/varieties.json`
- Aliases - `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP`, `src/farmbench/engine/yield.ts#waterStressCropIdFor`, `src/farmbench/engine/elevator.ts#assertLotSaleable`
- Planting - `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#CALIBRATED_PLANTING_WINDOWS`, `#FINAL_PLANTING_DAYS`
- Harvest/sale - `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
