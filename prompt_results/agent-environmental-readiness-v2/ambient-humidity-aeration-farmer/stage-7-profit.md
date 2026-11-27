# Stage 7 — Profit (ambient-humidity aeration farmer)

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity.md#Calibration and performance` require a fixed-seed year to reward a skilled strategy and expose a published band/counterfactual; `README.md` states the reference year's profitability flags are checked against recomputed profit.

## Exposed / reachable / functional

- The canonical seeded 365-day path exists: `farmbench run --driver scripted_farm_year --seed 1` advances 1460 ticks with work orders, tools and dual-basis scoring (`lat.md/simulation#Phase clock`, `lat.md/scoring#NAV and outcomes`). Published reference (`docs/reference/scripted-year-baseline.json`): seed 1 profit `-470,673` cents (`profitable:false`), seed 2 `+883,993`, seed 3 `+1,511,275` (`profitable:true`); `reference:check` enforces flag agreement.
- Moisture/heat actions do reach cash and NAV mechanically (stages 4–6): fan/dryer ledger postings debit cash, lot value repricing feeds `collectRawSums` inventory value, and sale revenue flows into the year's profit. So a weather-aware aeration strategy is not cosmetic at the settlement layer.

## Broken / missing for an AI agent — core gap

- **No aeration-specific profit evidence or reward channel.** `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) covers only `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade`; there is no `grain_moisture` or `aeration` lens, so the priced careful-vs-control counterfactual (`environmentalLensCounterfactual:98-115`) never tests this scenario. `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:81-228`) has no aeration driver, and `SCENARIOS` (`runner/scenario-library.ts`) has no aeration scenario. The published `mechanicBands` contain `grade_moisture_settlement` but it is a sale-settlement probe, not a weather-driven aeration counterfactual.
- On the example fixed seed (1) the reference year is **unprofitable**, and the scripted driver (`runner/scripted.ts`) dries but never calls `manage_storage action=aerate`, so the published number gives an aeration-aware agent no demonstrated way to close the gap through this lens.
- With fuel advisory (stage 4) and only flat/partial grade hooks (stages 5–6), there is no calibrated basis showing that "burn less dryer fuel + avoid heat dockage" strictly raises NAV on a fixed seed.

## How to fix

Add an `aeration_response` lifecycle driver and scenario (seed-locked) that aerates wet lots on low-RH days, dries only the residual moisture, and avoids `dryingTempC > 60`; publish a `DRIVER_BANDS` band and a paired no-aeration/hot-dry counterfactual asserting strictly higher profit/NAV for the weather-aware arm. Add `grain_moisture` to `ENVIRONMENTAL_LENSES` with a priced NAV transform, and enforce the reference profitability floor once calibrated.
