# Stage 6 — Harvest and grade

Do `manage_bees harvest`, `honeyGrade` and `harvestCapacity` turn weather-depressed nectar into less extractable honey, a lower grade and less cash?

## What works

- **Harvest is a registered action** (`manage_bees`, `src/farmbench/tools/livestock/apiary.ts`) with a real harvest path (`registry-apiary-harvest.ts`), and honey lots then sell through `sellLivestockProduct` with a grade-derived quality multiplier (`honeyQualityMultiplier`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`).
- **Grade is computed from persisted state.** `honeyGrade` (`src/farmbench/engine/apiary-quality.ts#honeyGrade`) derives A/B/C/processing from residue violation, smoke taint, storage days and moisture, and `honeyGradeFromHiveState` reads the hive state. The grade drives both book value (`scoring.ts` `honeyGradeCents`) and the sale multiplier.
- **Capacity bounds the harvest.** `harvestCapacity` (`apiary-quality.ts#harvestCapacity`) limits extractable pounds.
- **Weather-depressed nectar reduces quantity:** less honey in the hive (stage 4) means less to harvest, so a bad-weather season yields less saleable honey.

## What is broken or missing for an AI agent

- **Grade is not weather-driven.** `honeyGrade`'s inputs do not include forage weather, nectar quality or dearth; a weather-starved colony can still grade A while yielding little. The prompt's remaining caveat notes this, and it is confirmed: weather changes quantity, not grade. (Medium.)
- **No harvest-timing signal.** The agent can see `forageIndex` and stored honey, but there is no tool that recommends harvesting on a flyable day vs waiting; `harvestCapacity` is a cap, not advice.

## Key references

- `lat.md/livestock.md#Apiary`, `lat.md/catalog-domains.md`
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#harvestCapacity`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
