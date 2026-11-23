# Stage 4 — Grade formation

The agent expects `harvestGrade` to consume both test weight and protein and set the lot grade. It does not. `harvestGrade` grades on moisture and test weight only (`harvest.ts:80-98`); protein is handled by a separate `maltingBarleyQuality` branch. Worse, on the default `standard` ruleset the "test weight" fed to `harvestGrade` is a synthetic `54 + 6·cumulativeQuality` value, and the lot's real `testWeight` field is never populated by the standard harvest path — so the test-weight half of the persona's lens is cosmetic outside the opt-in zoned path.

## What works

- `harvestGrade` is a real, validated function: rejects non-finite/negative inputs, returns `high moisture` above max moisture, `light test weight` below min test weight, `US No. 1` at ≥58 lb/bu, else `US No. 2` (`src/farmbench/engine/harvest.ts#harvestGrade:80-98`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- It has live production callers: `crop-completion.ts:1098-1101` (standard harvest fallback) and `crop-zones.ts:830-843` (zoned harvest). The zoned path computes a test weight (defaulting to the same quality-derived value) and **does** persist it on the lot at `crop-zones.ts:858`; the `harvestToInventory` helper validates and stores `testWeight` (`harvest.ts:353-356,371`).
- Actual measured test weights are exercised by unit tests (`tests/unit/engine/harvest.test.ts:20-23`: 53.9 → `light test weight`, 58 → `US No. 1`, 56 → `US No. 2`), proving the ladder works when a real number is supplied.
- Protein still reaches the lot grade in the standard path via `maltingGrade`, which takes precedence over `quality.grade` and the `harvestGrade` fallback (`crop-completion.ts:1090-1101`): grade = `crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? quality.grade ?? harvestGrade(…)`. [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

- **Protein is ignored by `harvestGrade`.** Its signature has no protein parameter (`harvest.ts:80-85`); the tests that appear to pass four arguments pass `maxMoisturePct`/`minTestWeight`, not protein (`harvest.test.ts:20-23`). The grade the persona expects from protein comes only from the separate malting branch.
- **Synthetic test weight on the standard path.** `crop-completion.ts:1100` calls `harvestGrade(..., 54 + 6·clamp(stand.cumulativeQuality))` — a 0–1 quality scalar mapped to 54–60 lb/bu, not any measured bushel weight. The comment at `:1088-1089` calls it "Provisional test weight from stand quality; … Calibrated per-crop test-weight curves are open."
- **The standard lot never stores `testWeight`.** The `harvestToInventory` call at `crop-completion.ts:1077-1104` passes id/cropId/quantity/unit/moisturePct/grade/valueCentsPerUnit/harvestReport but **no `testWeight`**, so `harvestToInventory` sets it to `null` (`harvest.ts:353,371`). The `light test weight` grade therefore never fires from a real measurement in the default ruleset. [[lat.md/architecture#Rulesets and comparability]]
- No tool surfaces the synthetic value or explains that grade came from a quality-derived proxy rather than a weighed sample.

## How to fix

- Add a state-derived, per-crop test-weight curve (or a measured sample) to the standard harvest path and pass it as `testWeight` in `crop-completion.ts:1077-1104`; keep the zoned path's `crop-zones.ts:830-843` curve as the single shared implementation so the two rulesets agree.
- Either extend `harvestGrade` with an optional protein/grade argument or document explicitly in `lat.md/crops` that test weight and protein grade through two different helpers (`harvestGrade` and `maltingBarleyQuality`), with `maltingGrade` taking precedence.
- Add a seeded assertion that a low-test-weight barley lot settles below a high-test-weight lot under `standard`, not only in the zoned path.

## Evidence

Source-verified: `harvest.ts:80-98,333-378`; `crop-completion.ts:1077-1104` (especially `:1090-1101`); `crop-zones.ts:820-868`; `tests/unit/engine/harvest.test.ts:20-23,55`. Caller traces across `src/` and `tests/`. Runtime quality-year probe unavailable (F-09).
