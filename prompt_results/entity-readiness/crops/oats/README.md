# Oats (`oats`) — FarmBench individual-entity readiness audit

- **Entity:** `oats` field crop, display name `Oats`.
- **Prompt:** `prompts/plan-prompt/crops-05-oats.md`.
- **Output folder:** `prompt_results/entity-readiness/crops/oats/`.
- **Evidence base:** current TypeScript under `src/farmbench` plus catalog JSON, read directly. `lat.md` design docs were read as intent; source is treated as truth. No prior audit was used to establish status.
- **Fixed frame for reasoning:** seed `farmbench` (engine default), default ruleset/catalog, default opening scenario, 365-day (four-phase) horizon. No runtime was executed, so every runtime claim is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the oats catalog identity, bu/ac seed conversion at 32 lb/bu, planting window, GDD/phenology path, harvest moisture/test-weight grading, storage spoilage and graded sale chain are present and source-wired. Several observability and quality-floor gaps remain (see findings O-01..O-04).
- **Economic viability:** **not established.** No fixed-seed 365-day run was executed and no audit may infer profitability from the catalog reference (90 bu/ac ceiling × 400¢/bu) or from one seed.

## Enhancement pass

Re-verified against the current tree (no runtime re-probe). Verdict unchanged: **Partially functional -> Partially functional**. Counts: **2 confirmed, 1 corrected, 1 invalidated, 0 new** findings. O-02 is invalidated: `get_crop_guide` now publishes `finalPlantingDay` for every crop in its `cropGuide` payload (`tools/registry/observability.ts:1787`). O-04 is corrected: the "high airflow required" note belongs to `winter_wheat`, not oats. O-01 and O-03 re-derived true.

## Stage matrix

| # | Stage | Verdict | Headline |
|---|-------|---------|----------|
| 01 | Identity, catalog and discovery | Partially functional | Identity/seed rate resolve at 32 lb/bu; final-planting deadline and nurse profile not surfaced by `get_crop_guide`. |
| 02 | Site and soil | Partially functional | Soil multipliers, trafficability, rotation pressure and mulch bonus are source-wired; no oats-specific proof of display-before-commit. |
| 03 | Nutrition | Partially functional | N/P/K uptake and settlement wired; 60 lb/ac reference is catalog-only, not a live recommendation engine for oats. |
| 04 | Weather and climate | Partially functional | 4.4 °C base, small-grain Ky, frost/heat/crusting helpers exist; Fahrenheit input is caller responsibility. |
| 05 | Management practices | Partially functional | Interventions mutate state; no-till refusal and mulch credit are generic, not oats-specific. |
| 06 | Planting calendar | Functional (source) | Mar 20–Apr 25 window, Apr 1–15 optimum, soil-temp gate 4 °C, final day 120, replant trigger all live. |
| 07 | Growth and monitoring | Partially functional | Phenology functions advance the stand; `get_field_status` publishes stage/stress, but no runtime confirmation. |
| 08 | Harvest timing | Partially functional | Moisture model, drydown, shatter/lodging helpers wired; 32 lb/bu used in test-weight band. |
| 09 | Harvest execution and grading | Partially functional | Header/combine settings, 16% severe gate, straw byproduct lot wired; test-weight grade floor is 30 lb/bu, not 32. |
| 10 | Sale economics | Partially functional | `settledLotPriceCents` + grade discounts apply to every outlet; food-grade oats needs a signed buyer (0.8× fallback). |
| 11 | Storage and spoilage | Partially functional | Night shrink/spoilage/mycotoxin wired with an oats-specific mould coefficient; "high airflow" is advisory, not a gate. |
| 12 | Unsellable and failed output | Partially functional | Severe-moisture/sample/refusal paths return zero payable with disposal; double-sale guarded by lot consumption. |
| 13 | Profit, invariants and repeatability | Not verifiable | Requires a fixed-seed run; not performed. |

## Top findings

- **O-01 (Medium)** Oats test-weight grade floor is `base−2 = 30 lb/bu` instead of the published 32 lb/bu band, so a 30–31 lb/bu lot grades US No. 2 while the food-grade contract requires ≥32. `src/farmbench/engine/crop-quality.ts#grainTestWeightBand`.
- **O-02 (Low) [INVALIDATED in enhancement pass]** `get_crop_guide` publishes `finalPlantingDay` for every crop in `cropGuide` (`tools/registry/observability.ts:1787`), so oats' day-120 deadline is visible; only the secondary `window` object restricts it to sorghum.
- **O-03 (Low)** The oats nurse-crop role exists as `oats_nurse` in `INTERCROP_PROFILES` but the crop guide only prints a generic strip-intercrop note; the companion option is not enumerated for deliberate choice. `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`.
- **O-04 (Low)** Oats' "high airflow required" storage note is documentation only; no aeration-hours gate distinguishes oats from other grain. `src/farmbench/catalog/data/grain-handling.json` + `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`.

## Documents

- `stage-01-identity-catalog-discovery.md`
- `stage-02-site-and-soil.md`
- `stage-03-nutrition.md`
- `stage-04-weather-and-climate.md`
- `stage-05-management-practices.md`
- `stage-06-planting-calendar.md`
- `stage-07-growth-and-monitoring.md`
- `stage-08-harvest-timing.md`
- `stage-09-harvest-execution-and-grading.md`
- `stage-10-sale-economics.md`
- `stage-11-storage.md`
- `stage-12-unsellable-output.md`
- `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
