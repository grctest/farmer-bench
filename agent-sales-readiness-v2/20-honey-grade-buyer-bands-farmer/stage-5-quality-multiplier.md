# Stage 5 — Quality multiplier

`honeyQualityMultiplier` is live (not dead) and earns a state-derived grade premium at sale. It is, however, compounded with the lot's grade multiplier, producing a stronger discount than the published single grade haircut.

## What works

- `honeyQualityMultiplier(state)` (`registry-livestock-sales.ts:149-167`) derives each hive's grade from `honeyGradeFromHiveState` (`apiary-quality.ts:596-612`), honours only a worse stored grade, and returns the minimum `gradeMultiplier` across hives (`:164-166`). Its production caller is `:320`.
- `gradeMultiplier` (`market-sale-paths.ts:220-223`) is derived from the canonical `GRADE_DISCOUNTS` table (`:22-37,205-217`): A → 1, B → 0.9, C → 0.72, processing → 0.4.
- The resulting `productQualityMultiplier` (clamped [0.25,1.5], `registry-livestock-sales.ts:336-340`) multiplies base revenue at `:704-709`, and the buyer premium multiplies it at `:707`, so grade and standing both reach cash. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- `lotQualityMultiplier` (`:325-334`) reads `gradeMultiplier(lot.grade)` on the honey lot, which was already stamped from hive/storage grades at harvest (`registry-apiary-harvest.ts:216-232,325`). Multiplying it with the hive-derived multiplier (`:320`) applies the grade discount twice; a C-grade lot pays ~0.52 of base before standing, not the published 0.72.
- Honey `priceMultiplier` from `apiaryStorageQuality` is also applied to harvest book value (`registry-apiary-harvest.ts:233`), so a long-stored lot can be discounted three times across book value and sale.
- No single "effective grade multiplier" is published to the agent; `get_apiary_quality` reports the hive `priceMultiplier` only (`observe-views.ts:681`).

## How to fix

Apply exactly one honey grade multiplier at sale (prefer the lot-carried grade if harvest already priced it), and publish that effective multiplier in observation.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:149-167,320-340,704-709`; `engine/apiary-quality.ts:596-612`; `engine/market-sale-paths.ts:22-37,205-223`; `tools/livestock/registry-apiary-harvest.ts:216-234,325`; `engine/observe-views.ts:681`.
- Probe unavailable (F-08). [[lat.md/livestock#Apiary]]
