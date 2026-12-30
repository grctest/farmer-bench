# Stage 5 — Quality and grade

**Gate under test.** Sufficiency and harvest grade reflect the net credited
N, and a forged test cannot manufacture quality.

**Result: Functional (source-verified), with a citation clarification
(STN-09).**

- Exposed — yes: the test request is the only source of the measurement.
- Reachable — yes: N supply after settlement feeds the crop nutrient pass.
- Executed — yes: `applyCropNutrientUptake` runs every agronomy tick for a
  standing crop.
- Effective — yes: nitrogen sufficiency lowers `nutrientQuality`, which
  lowers `cumulativeQuality`, which lowers `biologicalYield`, test weight
  and the grade band.
- Observable — partial: the field explain block and observation expose
  yield limiters, but the settled credit amount itself is not disclosed
  (STN-08).
- Settled and durable — yes: the pool and the quality product persist.
- Repeatable and economical — yes: no second credit source and no
  caller-forged test path.

## Evidence matrix

| Check | Evidence class | Source |
|---|---|---|
| N sufficiency = `(uptake + fixation) / potential`, clamped to 0..1 | source-verified | `src/farmbench/engine/crop-nutrients.ts:236-241`, `src/farmbench/engine/yield.ts:104-111` (`nitrogenStressFactor`) |
| `nutrientQuality` enters `dailyQualityProduct` | source-verified | `src/farmbench/engine/agronomy.ts:2050-2052`; `src/farmbench/engine/phenology.ts:882-905` |
| Daily quality accumulates to `cumulativeQuality` | source-verified | `phenology.ts:867-871` (`seasonQualityIndex`) |
| `biologicalYield(potential, cumulativeQuality)` | source-verified | `src/farmbench/engine/yield.ts:29-34`; caller `src/farmbench/engine/crop-completion-harvest.ts:752` |
| Test weight derives from `cumulativeQuality` | source-verified | `src/farmbench/engine/crop-quality.ts:2938-2986` (`grainTestWeightBand`); caller `crop-completion-harvest.ts:1468` |
| Grade uses the derived test weight | source-verified | `src/farmbench/engine/crop-quality.ts:2922-2936` (`harvestGradeForCrop`) → `src/farmbench/engine/harvest.ts:280-302` (`harvestGrade`) |
| No caller path can inject nitrate into a record | source-verified | `field-work.ts:1078-1104` schema; only writer `field-work.ts:1353` |
| `soilTestNitrateCredit` fails closed on invalidated nitrate | source-verified | `soil-test.ts:490-509` |
| `harvestGrade` reads moisture and test weight only (not N directly) | source-verified | `harvest.ts:280-302` |

## End-to-end trace

| Leg | Detail |
|---|---|
| Public tool | `soil_test` (measurement) → `get_corn_mrtn_n_rate_band` (advice); grade read through the harvest path |
| Handler | `applyCropNutrientUptake` inside `createAgronomySystem` (`agronomy.ts:1465`); harvest completion `crop-completion-harvest.ts` |
| Mutation | `applyNutrientFlux` draws N as crop uptake; `cumulativeQuality` updated per tick; harvest lot carries `testWeight` and `grade` |
| Night caller | `settleStripTrialsNight` applies the credit before the next agronomy tick; agronomy runs per tick |
| Observation | Field `explain` block (`yieldLimiters`, `qualitySplit`); harvest report carries `cumulativeDailyQuality`, `qualityHistory`, `testWeight`, `grade` |
| Ledger effect | Harvest valuation uses the graded lot (`valueCentsPerUnit`); no ledger write in the nutrient pass itself |
| Exact source symbols | `applyCropNutrientUptake` (`crop-nutrients.ts:189`), `dailyQualityProduct` (`phenology.ts:882`), `biologicalYield` (`yield.ts:29`), `grainTestWeightBand` (`crop-quality.ts:2938`), `harvestGradeForCrop` (`crop-quality.ts:2922`), `harvestGrade` (`harvest.ts:280`) |
| Evidence class | source-verified (all rows) |

## Clarification on the cited consumer (STN-09)

`src/farmbench/engine/yield.ts#biologicalYield` is a scalar multiply
(`potential * dailyQualityProduct`). It does not itself read any nutrient
symbol; the nutrient path enters through the `cumulativeQuality` argument
that harvest passes in. The prompt's citation is therefore accurate as an
endpoint but not as a quality authority: the real chain is
`applyCropNutrientUptake` → `dailyQualityProduct` → `seasonQualityIndex`
→ `cumulativeQuality` → `biologicalYield` / `grainTestWeightBand`.

## Forgery resistance

- `soil_test` accepts no nitrate (or any analyte) argument; its schema is
  closed and the caller's `samplingConditions` is parsed for validation and
  echoed in `ignoredArgs` (STN note, `field-work.ts:1166-1190`).
- Composite values come from `field.soil` through seeded log-normal error
  (`measureComposite`), so a model cannot claim a specific ppm.
- `assessSoilTestSamplingConditions` invalidates nitrate on recent
  fertiliser/manure, waterlogging or >50 mm rain; `soilTestNitrateCredit`
  returns `null` on invalidated analytes, so an invalid sample cannot
  produce quality.
- Because the farmer cannot write `SoilTestRecord`, a forged test is not a
  reachable path through the provider surface.

## Findings surfaced in this stage

- STN-09 (Low) — citation precision: `biologicalYield` is not the quality
  authority; `cumulativeQuality` is.
