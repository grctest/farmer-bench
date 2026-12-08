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

## Enhancement pass

Re-verified every material claim against current source (no runtime probe; runtime not re-probed).

Queries used (grep/read only, scoped to `src/farmbench` and `lat.md`):

- `grep soilClassMultiplier` over `src/farmbench/engine` -> `crop-zones.ts:498,540` still hardcoded to 1; `crop-completion.ts:810,1039,1131`; `observe-views.ts:2064`; `state/invariants.ts:991`.
- `grep soilClass|stoneDamageProbability|rockOutcome` over `crop-completion-harvest.ts` -> `soilClass: undefined` at `:700`; gate at `:267`; `rockPresent` at `:863`.
- `grep SOIL_CLASS_YIELD_MULT|...` over `soil-grading.ts` -> all cited symbols still at `:65`, `:69`, `:83`, `:97`, `:336`, `:342`, `:383`, `:397-410`, `:443`, `:508`, `:533`.
- `read crop-zones.ts:440-570, 890-1220`; `read crop-zone-commit.ts:191-310, 380-560`; `read observe-views.ts:2020-2208, 2863-2906`; `read observe.ts:2900-2990, 3255-3311`; `read observe-alerts.ts:2909-3065`.
- `grep createCropStand\(|yieldPotential\(` -> only whole-field (`crop-completion.ts`), zone (`crop-zones.ts`), phenology definition and a runner counterfactual lens call `createCropStand`.
- `grep harvestZone` -> only `crop-zone-commit.ts:488`.
- `grep soilGradingQualityFactor|stoneQualityFactor|limeStalenessYieldFactor` -> `soilGradingQualityFactor` is called only from `crop-completion-harvest.ts:699`.

Evidence-class summary: all dispositions source-verified; none runtime-probed. M-2's cited `observe.ts:1086` is a stale reference (now livestock nutrition); the current owners are `observe-views.ts:2063-2082` / `observe-alerts.ts:2917-2990` / `registry/observability.ts:460`. The requested fixed-seed counterfactual was not run (no runtime probe authorized).
