# Corn (`corn`, "Corn (field)") - individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-01-corn.md`
Rules: `prompt_results/_rerun/RULES.md` (source-only, no full test suite, no runtime probe).
Evidence base: **source-only**. No fixed-seed season was run; no dispatcher probe; no live model provider.
Run configuration if one is later executed: seed 1, ruleset `realism_v1`, opening scenario with one owned field, horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Corn is a first-class catalog crop with a distinct early hybrid, real varieties whose maturity is clamped into the stand's GDD target, live planting/heat/water/nutrient/harvest/storage/sale paths, and one settled-price authority shared by every outlet. The named gates are almost all live. The exception is green snap: `greenSnapFactor` is exported and never called, so V8-V12 wind damage cannot occur (CG-01). Three smaller seams are duplicated or unwired (CG-02..CG-05).
- **Economic result: not established.** No fixed-seed corn year was run. The catalog's 460c/bu spot reference, 220 bu/ac ceiling, 148 lb/ac N reference and the 22% severe moisture gate are source-verified, but profitability depends on weather, yield realization, drying/freight and channel choice that only a run can settle.

Findings: 8 active (0 Critical, 0 High, 1 Medium, 7 Low) - see [findings-and-fixes.md](findings-and-fixes.md).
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
| 11. Storage, rot and spoilage-to-price | [stage-11-storage.md](stage-11-storage.md) |
| 12. Unsellable and failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) |
| 13. Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Key entry points

- Catalog - `src/farmbench/catalog/data/crops/corn.json` (GDD 10/30, 1,425 C-days, 33,500 seeds/ac, 0.955 stand, harvest Sep 20-Nov 10, 220 bu/ac ceiling, 460c/bu spot, 148 lb/ac N reference)
- Crop loading - `src/farmbench/catalog/crops.ts#loadCropCatalog`, `src/farmbench/catalog/schemas.ts#CROP_IDS`
- Varieties - `src/farmbench/engine/varieties.ts#VARIETIES` (`corn-95rm`, `corn-105rm`, `corn-115rm`, `corn_early_95rm`)
- Growth - `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForGdd`
- Harvest - `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/harvest.ts#harvestToInventory`
- Sale - `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`
