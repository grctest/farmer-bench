# Stage 4 — Drying recovery

Check: Check `grainGradeAfterDrying`; does drying restore grade and therefore price?

## What works

`grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:1836-1854`) promotes `high moisture` to `US No. 1` inside the catalog safe band, else `US No. 2`/`US No. 3`. It is applied by `dryGrainLot` (`drying.ts:457-489`) and the public storage tools (`tools/registry/storage.ts:707-724,899-920`). Because `sell_spot` reads the current lot grade (`markets-tool-sell-spot.ts:551-553`) and `settledLotPriceCents` haircuts it (`market-sale-paths.ts:215`), the recovery changes payable price.

## What is broken or missing for an AI agent

Drying only recovers the `high moisture` label; an aged `US No. 3` or `sample` lot is **not** restored by drying (`crop-quality.ts:1841` returns the grade unchanged). An agent expecting reconditioning to undo aging will be wrong.

## How to fix

Document the narrow scope of `grainGradeAfterDrying` and, if aging recovery is desired, add an explicit reconditioning helper with its own cost curve.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
