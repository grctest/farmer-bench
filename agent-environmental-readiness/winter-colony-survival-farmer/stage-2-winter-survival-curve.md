# Stage 2 — Winter survival curve

The question is whether the calibrated loss curve actually decides how many colonies survive winter. It does not. `apiaryWinterSurvivors` and `CALIBRATED_APIARY.winterLossPct` are real, tested helpers with no production caller; the season applies only a small generic daily mortality from the low-confidence catalog, so 25–35% overwinter death is cosmetic.

## What works

- The calibrated band is defined and testable: `CALIBRATED_APIARY.winterLossPct = { min: 25, max: 35 }` and `apiaryWinterSurvivors(hives)` returns `hives * (1 - 30/100)` at the midpoint (`src/farmbench/engine/calibrated-livestock.ts:283-294,312-320`). A unit test asserts `apiaryWinterSurvivors(100) === 70` (`tests/unit/engine/calibrated-livestock.test.ts:7,137`). [[lat.md/livestock#Apiary]]
- The band is re-exported from the apiary engine module (`src/farmbench/engine/bees.ts:3-8`), so it is reachable to any caller that imports `bees.ts`.
- The apiary tick does reduce population every day: `updateColony` applies `rules.daily_mortality_rate / 4` per tick when queenright (`src/farmbench/engine/bees.ts:744-760`), with `daily_mortality_rate = 0.0005` from the catalog (`catalog/data/apiary/apiary.json:18`). Over a full year that is ≈17% attrition, so colony strength is not completely frozen.

## What is broken or missing for an AI agent

- **F-01 — the calibrated winter-loss curve is dead code.** `apiaryWinterSurvivors` is referenced only in its own definition (`calibrated-livestock.ts:313`) and the re-export (`bees.ts:5`); `CALIBRATED_APIARY.winterLossPct` is read only inside that helper (`calibrated-livestock.ts:316-317`). No call exists in `bees.ts#createApiarySystem`, `systems.ts`, `facade.ts`, `dispatcher.ts`, any runner/driver, or any tool. [[lat.md/livestock#Apiary]] presents the curve as live calibration; it is not.
- **No seasonal mortality at all.** `createApiarySystem` uses one flat `rules.daily_mortality_rate / 4` for every tick, in nectar season and winter alike (`bees.ts:755-758`). There is no winter-specific death term, so the 30% expected loss band never removes a hive. A 10-hive apiary under good management keeps ~8.3 hives after a year from generic mortality, but cannot be pushed to the 7-hive calibrated outcome by any tool choice.
- **The band is only documentation in the live economy.** The only production read of `CALIBRATED_APIARY` is `pollinationContractCentsPerHive`, written as a metadata field `calibratedFeeBandCentsPerHive` on a settled contract (`bees.ts:1011-1012`); it never prices the contract (see [stage 6](stage-6-spring-build.md)). `surplusHoneyRevenueCentsPerHive` is likewise test-only (`calibrated-livestock.test.ts:132-133`).
- **The live constants are explicitly low-confidence.** The colony block in `catalog/data/apiary/apiary.json:7-31` carries `"provenance": {"source": "estimate", "confidence": "low"}` (`:32`), so even the mortality that *is* applied is provisional, not the central-Iowa calibrated build claimed in [[lat.md/livestock#Apiary]].

## How to fix

- Wire the curve at the winter boundary: in `createApiarySystem` (`bees.ts:595-1113`), on the `night` tick of the last winter day (or at the day-60 assessment at `:887-907`), call `apiaryWinterSurvivors` against the live hive count and remove whole colonies deterministically on the isolated `apiary` stream, using `CALIBRATED_APIARY.winterLossPct` bands (possibly modulated by feed deficit, mite load, and queen status from the other stages). Do not apply it twice (the generic daily mortality already runs year-round).
- Persist `winterLossApplied` / `springSurvivors` on `ApiaryState` (`bees.ts:71-97`) and echo them in `ApiaryObservation` (`observe.ts:212-225`) and `get_apiary_quality` (`foundation.ts:382-427`) so the agent sees the outcome.
- Add a seeded integration test driving `createRun` → `createSession` → `invokeTool` through 365 ticks that asserts at least one colony is removed when winter loss fires and that a prepared apiary beats an unprepared one on survivors; `apiaryWinterSurvivors(100) === 70` alone is not enough.
- Either replace the low-confidence catalog mortality with the calibrated value or explicitly register the delta in `PROVISIONAL_REGISTER` / `SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).

## Evidence

Source-verified: `calibrated-livestock.ts:283-320`; `bees.ts:3-8,595-760,1011-1012`; `catalog/data/apiary/apiary.json:7-32`; `tests/unit/engine/calibrated-livestock.test.ts:7,127-139`; `systems.ts:16,167-169`; `facade.ts:247`; `dispatcher.ts:393`. Source-wide caller trace found no production caller of `apiaryWinterSurvivors`. Runtime probe unavailable (environment EIO), see folder README.
