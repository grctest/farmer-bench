# Stage 4 — Drying decision

Check: Call `estimateDrying` and `grainGradeAfterDrying`; do they change the lot state, grade and eventual price?

## What works

`estimateDrying` (`src/farmbench/engine/drying.ts:132-170`) is reachable through the storage tool family: `src/farmbench/tools/registry/storage.ts:1375-1380` calls it to price a dry batch. `dryGrainLot` (`drying.ts:457-489`) rewrites quantity, moisture, value and `grade: grainGradeAfterDrying(...)` (`:476-482`); public `store_grain`/`manage_storage` paths apply the same regrade at `storage.ts:707-724` and `:899-920`. `grainGradeAfterDrying` promotes `high moisture` to `US No. 1` inside the crop safe band (`src/farmbench/engine/crop-quality.ts:1836-1854`), changing the haircut from 0.12 to 0 (`grade-discounts.ts:29,38`).

## What is broken or missing for an AI agent

Citation drift: the prompt names `drying.ts#grainGradeAfterDrying`, but `drying.ts:10` only imports it; the definition is `crop-quality.ts:1836`. The tool publishes the estimate but not a projected post-dry settlement price. No seed-1 cash comparison was run.

## How to fix

Update the citation to `crop-quality.ts#grainGradeAfterDrying` and add `projectedSettlementCentsPerBu` to `estimateDrying` output.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
