# Verification - soil class ceiling stones farmer

Method: static trace of the public tool surface and engine symbols in the current `src/` tree, plus the non-test `lat.md` docs. No live model provider was invoked and the season was not executed (the run would require the `bash` tool, which this audit is constrained not to use). Each finding cites a file and symbol that can be re-checked by grep/read.

## Re-checkable claims

- Class table: `SOIL_CLASS_YIELD_MULT` (`src/farmbench/engine/soil-grading.ts:65`), `soilClassYieldMultiplier` (`:83`).
- Whole-field application: `crop-completion.ts:810` into `yieldPotential` (`crop-completion.ts:1039`, `src/farmbench/engine/yield.ts:20`).
- Zoned bypass: `soilClassMultiplier: 1` at `src/farmbench/engine/crop-zones.ts:498` and `:540`.
- Harvest grading with `soilClass: undefined`: `src/farmbench/engine/crop-completion-harvest.ts:700`.
- Compaction: `compactionUplift` (`soil-grading.ts:97`) applied at `crop-completion.ts:1187` and `crop-operations.ts:1715`.
- Stones: `stoneBruiseDockagePct` (`soil-grading.ts:336`), `stoneDamageProbability` (`:342`), gated by `rockOutcome.damageCostCents > 0` at `crop-completion-harvest.ts:267`.
- Lime: `LIME_STALE_SEASONS` / `LIME_STALE_DAYS_WITHIN_HORIZON` (`soil-grading.ts:397-410`), `limeStaleStatus` (`:443`), applied at `crop-completion-harvest.ts:713`.

## Not verified dynamically

- Profit difference between two soil classes under identical management on `--seed 1`. Requires running the season; recommended as a follow-up counterfactual (stage 6).
