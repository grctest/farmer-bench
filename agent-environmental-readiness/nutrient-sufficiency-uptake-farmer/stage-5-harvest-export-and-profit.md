# Stage 5 — Harvest export and profit

The final question: does a fixed-seed 365-day year make nutrient physiology consequential, and can the agent turn it into profit? **Consequential in yield, yes; profitable or proven to pay, no.** Harvest settlement really removes the exported nutrients from the soil and really multiplies accumulated quality into realized yield. But the published reference year loses money on every fixed seed, there is no nutrient-vs-control counterfactual, and soil nutrient pools have no terminal NAV value — so good physiology cannot be shown to move the score.

## What works

- `settleCropNutrientsAtHarvest` (`src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:283-359`) is called from the harvest work-order completion (`crop-completion.ts:819-825`) with the stand's accumulated `soilNutrientUptakeKgHa`. It computes removal from `harvestedYieldPerAcre` via `cropNutrientRemovalKgHa` (`nutrient-demand.ts:382-421`), caps `extraExport` at the available pool (`:318-331`, so a high realized yield cannot overdraw soil), and returns leftover uptake to the organic/P/K pools (`:337-357`). This is a real soil mutation at harvest. [[lat.md/crops#Yield and harvest]] [[lat.md/crop-operations#Nutrient uptake and settlement]]
- The uptake total it consumes is genuinely accumulated across the season: `advanceFieldCrop` sums each tick's `soilNutrientUptakeKgHa` onto the stand (`crop-completion.ts:1374-1383`), initialized to zero at planting (`:1113`).
- Realized yield is `biologicalYield(yieldPotential, cumulativeQuality)` (`crop-completion.ts:786-789`) then `harvestedYield` with moisture/delay loss (`:814-818`), graded into a saleable lot. Because `cumulativeQuality` embeds `nutrientQuality × phQualityFactor` (Stage 4), nutrient management changes the harvested bushels and therefore the lot value.
- Scoring is live and dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`), standing crops are quality-valued through `growingCropValueCents` (`crop-valuation.ts:34-53`), and the season is exactly 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/scoring#NAV and outcomes]] [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot. Root `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the shipped economics need external calibration and no profitability floor is enforced. A nutrient-physiology agent cannot be shown to turn the edge into a positive score.
- **No nutrient counterfactual or driver exists.** `docs/reference/` holds only `scripted-year-baseline.json`; `LIFECYCLE_DRIVERS` / `SCENARIOS` ([[lat.md/runner-scripts#Lifecycle drivers]]) publish no sufficiency or staged-uptake band. There is no seeded assertion that an agent using beta-timed applications beats a flat-rate or no-fertilizer planter on yield or NAV, so the persona's entire strategy has no acceptance test.
- **Soil nutrient status has no terminal NAV value.** `scoreFarmRun` has no soil N/P/K bucket (the only soil-adjacent entries in `scoring.ts:117-118` are `soil_moisture`/`soil_probe` sensor capabilities), and `growingCropValueCents` values only the standing crop (`crop-valuation.ts:34-53`). Residual P/K/lime left in the ground is a pure cost at settlement; the agent is rewarded only for current-year yield, which weakens the "keep sufficiency in range" incentive to a single-season bet.
- **The scripted baseline is a partial lifecycle, not this persona.** [[lat.md/runner-scripts#Scripted farm driver]] describes `scripted_farm_year` as a deterministic crop-and-layer regression script that dries and delivers grain; it does not optimize N/P/K against beta curves. Its loss cannot be attributed to nutrient mismanagement, but it also provides no evidence that nutrient management helps.
- With the pH lever inert (F-01) and the sufficiency exponent small (F-04), the portion of NAV the agent *can* move is narrow: roughly a 13% daily-quality swing for corn at sufficiency 0.5, before other stresses and the 1460-tick fixed-cost drag.

## How to fix

1. After F-01–F-04 land, add a fixed-seed `nutrient_response` lifecycle driver/scenario that plants corn, applies a beta-timed N/P/K program from `get_nutrient_status`, and publishes a `DRIVER_BANDS` entry; assert its yield and NAV exceed a no-fertilizer and a flat-rate arm on seed 1 (`runner/lifecycle-drivers.ts`, [[lat.md/runner-scripts#Lifecycle drivers]]).
2. Rebalance fixed household/rent/capital draw or calibrate yields so at least one published fixed-seed year clears a profitability floor, and enforce that floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity-evidence#Baselines]]).
3. Consider a small terminal soil-fertility NAV bucket for residual plant-available P/K (provisional, banded) so long-run sufficiency stewardship is not scored as pure loss; verify it cannot be gamed by dumping cheap fertilizer on day 364.
4. Add a seeded property test that a lower-nutrient field produces lower `biologicalYieldPerAcre` and lower terminal NAV than a matched control, and that harvest export debits only the available pool.

## Evidence

Source-verified: `crop-nutrients.ts:283-359`; `crop-completion.ts:786-825,1113,1374-1383`; `nutrient-demand.ts:382-421`; `crop-valuation.ts:34-53`; `scoring.ts:117-118` and `#scoreFarmRun`; `docs/reference/scripted-year-baseline.json`; root `README.md:3-7`. Runtime `bun run farmbench --help` / `catalog check` / seeded-driver probes unavailable (environment EIO), see folder README.
