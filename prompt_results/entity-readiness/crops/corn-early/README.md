# `corn_early` - FarmBench individual-entity readiness audit

Entity: `corn_early` ("Corn (early hybrid)"). Prompt: `prompts/plan-prompt/crops-02-corn-early.md`.
Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon.
No runtime probe, no tests, no live provider: runtime behaviour is **not re-probed**.

## Verdict

- Overall: **Partially functional**
- Technical support: **Partially functional**
- Economic result: **not established** (source-only audit; no fixed-seed run)

`corn_early` is a genuine catalog entity - its own id, display name, GDD basis (10/30 C, 1,250 C-days), yield ceiling (195 bu/ac), planting and harvest windows, 460 c/bu spot reference and 150 lb/ac N reference - and it deliberately aliases to `corn` for seed bushel weight, Ky water stress, stress weights, specialty spread and grain handling. The full plant -> grow -> harvest -> store -> sell loop is wired through the shared corn path. The entity's advertised trade-off is only partly simulated: the early hybrid has no replant trigger, is *more* frost-tender than full-season corn, its 55% disease rating is nearly cosmetic, and its -4% seed premium rounds away at purchase.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog and discovery | [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md) | Partially functional |
| 2 | Site and soil: best and worst ground | [02-site-and-soil.md](02-site-and-soil.md) | Fully functional |
| 3 | Nutrition: good and bad | [03-nutrition.md](03-nutrition.md) | Fully functional |
| 4 | Weather and climate: good and bad | [04-weather-and-climate.md](04-weather-and-climate.md) | Partially functional |
| 5 | Management practices: best and worst | [05-management-practices.md](05-management-practices.md) | Fully functional |
| 6 | Planting calendar: right, too early, too late | [06-planting-calendar.md](06-planting-calendar.md) | Partially functional |
| 7 | Growth and monitoring | [07-growth-and-monitoring.md](07-growth-and-monitoring.md) | Partially functional |
| 8 | Harvest timing: right, too early, too late | [08-harvest-timing.md](08-harvest-timing.md) | Fully functional (CE-07 caveat) |
| 9 | Harvest execution and quality grading | [09-harvest-execution-and-grading.md](09-harvest-execution-and-grading.md) | Fully functional (CE-13 caveat) |
| 10 | Sale economics by quality grade | [10-sale-economics.md](10-sale-economics.md) | Partially functional |
| 11 | Storage: rot by condition, spoilage to price | [11-storage.md](11-storage.md) | Fully functional (CE-08 caveat) |
| 12 | Unsellable and failed output | [12-unsellable-and-failed-output.md](12-unsellable-and-failed-output.md) | Fully functional (CE-03 caveat) |
| 13 | Profit, invariants and repeatability | [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) | Not verifiable (economics) |

Master list: [findings-and-fixes.md](findings-and-fixes.md) · Method and evidence classes: [verification.md](verification.md).

## Findings summary

**Critical 0 · High 2 · Medium 8 · Low 9** (19 total, all source-verified).

| ID | Severity | One line |
|---|---|---|
| CE-06 | High | No `REPLANT_TRIGGERS` entry for `corn_early`: replant recommendation never fires. |
| CE-07 | High | Frost hardiness 2 C for `corn_early` vs 0 C default for `corn`: the frost-escape hybrid is the more tender crop and needs a frost override corn does not. |
| CE-02 | Medium | Late-planting settlement uses corn-magnitude tiers; the steeper early-corn slope is not the authority. |
| CE-03 | Medium | RMA profile (APH 187.2, prevented planting 0.55, final day 155) contradicts the documented non-RMA status. |
| CE-08 | Medium | `grainMoistureBandsForCrop` and the storage invariant do not resolve `corn_early` to corn's profile. |
| CE-09 | Medium | `get_crop_guide` hides the inherited profile, the catalog SKU traits and `ip_corn`. |
| CE-10 | Medium | 55% disease resistance is nearly cosmetic (one daily-quality weight, ~1.8% vs corn). |
| CE-11 | Medium | -4% seed premium rounds away on the 1-cent/seed purchase price. |
| CE-17 | Medium | `greenSnapFactor` has no production caller: green snap is not simulated. |
| CE-18 | Medium | Nitrogen-stress readout is published only for sorghum, not `corn_early`. |
| CE-01 | Low | Catalog provenance is estimate/fs25_reference at low confidence. |
| CE-04 | Low | -8-day maturity is only a GDD delta; no explicit maturity-days field is consumed. |
| CE-05 | Low | Variety SKU traits are estimate/low confidence. |
| CE-12 | Low | `finalPlantingDay` is published as a raw Jan-based day beside run-day windows. |
| CE-13 | Low | The 195 bu/ac ceiling is a potential multiplier, not a hard lot bound. |
| CE-14 | Low | `maturity_offset_days` is applied as a percent of GDD rather than as days. |
| CE-15 | Low | The early SKU is filed under `crop_id: "corn"`. |
| CE-16 | Low | Nutrient baseline target (200 bu/ac) exceeds the 195 bu/ac ceiling. |
| CE-19 | Low | Prompt-cited `applyCombineLoss` does not exist; the live path is `combineLossFromSettings`. |

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/corn_early.json`: GDD 10/30/1,250, planting Apr 10-May 25, optimum Apr 15-May 5, harvest Sep 5-Oct 15, ceiling 195 bu/ac, spot 460 c/bu, N reference 150 lb/ac, 33,500 seeds/ac, 0.955 stand.
- `src/farmbench/catalog/data/crops/corn.json`: 1,425 GDD, 220 bu/ac, Sep 20-Nov 10 harvest - the full-season comparator.
- `src/farmbench/engine/yield.ts#waterStressCropIdFor` maps `corn_early` to `corn` for Ky (overall 1.3, V6-V12 0.4, VT-R1 1.5, R2-R5 0.8).
- `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` maps `corn_early` to `corn` for the 13-15% safe, 56 lb/bu, 22% severe, 1.3-1.4 shrink, 4-8 c/bu/pt drying profile.
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.corn_early` (optimal day 115, late 0.012) and `#CALIBRATED_PLANTING_WINDOWS.corn_early` (105-125, late tiers shared with corn).
- `src/farmbench/engine/varieties.ts#VARIETIES` `corn_early_95rm` (92 RM, 1,150 GDD, 0.96 yield, 0.55 disease, 9,408 c/ac) beside the catalog SKU `corn_early_95rm` (-8 days, 96%, 55%, -4%).
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn_early`: APH 187.2 = 195 x 0.96, corn's prices and premiums, final planting day 155, prevented-planting factor 0.55.
