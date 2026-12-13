# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `precision-agronomy.md#Soil testing`,
`nutrient-herd-detail.md#Recommendations`, `crops.md#Nutrients and fertilizer`
and `validity-evidence.md`.

## What was verified (source-verified)

- Tool registration and schema for `soil_test`
  (`field-work.ts:1030-1080`, `registry.ts:390-418`), the MRTN advice tool
  (`observe.ts:753-830`) and the fertiliser order path
  (`registry-work-orders.ts:1440-1670`).
- Boundary plumbing: `availableToolsForState` (`registry.ts:955-978`),
  `normalizeToolArgKeys`/`validateToolArgs` (`runner/dispatcher.ts:1283-1300`),
  `invokeTool` (`dispatcher.ts:924-946`).
- Measurement authority `createSoilTestRecord`/`measureComposite`
  (`soil-test.ts:353-455`, `:777-890`).
- Credit and settlement `soilTestNitrateCredit` / `settleSoilTestNitrateCredits`
  (`soil-test.ts:484-525`, `:527-575`), Night caller
  (`finance-system.ts:201` -> `strip-trials.ts:332`).
- Shared nutrient writer `applyNutrients`/`applyNutrientFlux`
  (`soil.ts:683-692`, `:747-788`) and the ppm conversion (`:811-827`).
- Recommendation authority `authoritativeCreditedNRecommendation`
  (`nutrient-recommendations.ts:462-483`) with its credit sum (`:600-640`).
- Uptake and quality `applyCropNutrientUptake` (`crop-nutrients.ts:250-325`),
  agronomy fold (`agronomy.ts:1970-1976`), `dailyQualityProduct`
  (`phenology.ts:740-777`), `yieldPotential`/`biologicalYield` (`yield.ts:16-33`).
- Fertiliser completion `crop-operations.ts:540-605`.

## What could not be verified

- Any runtime behaviour: whether the 365-day run reaches terminal state,
  whether Night settlement timing leaves a material nitrate gap, whether the
  quality response is material. Source-derived arithmetic proves the double use
  is possible; it cannot prove a dispatcher path succeeds.
- Calibration quality of the MRTN bands and the nitrate error model (marked
  provisional in source).
- Economic magnitude of the F1 top-up: no seeded run was executed.

## Commands / queries used

`grep` tool and `grep -rn`/`sed` reads:

```text
soilTestNitrateCredit|settleSoilTestNitrateCredits|createSoilTestRecord
authoritativeCreditedNRecommendation|soilNitrateLbNPerAcre|nitrateCreditDecay
applyCropNutrientUptake|nutrientQuality|dailyQualityProduct|yieldPotential|biologicalYield
applyNutrients|applyNutrientFlux|soilTestPpmToKgHa
settleStripTrialsNight|financeSystem.runNight
measureComposite|nitrateNitrogenKgHa
```

No `bun test`, no check chain, no dispatcher or model-provider run, no
`lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all six findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (state-derived composites, STN-03 cadence, zone parity) were re-checked against current source |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
