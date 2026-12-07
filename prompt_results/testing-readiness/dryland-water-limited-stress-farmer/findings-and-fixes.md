# Findings and fixes: dryland / water-limited stress

Ranked by severity. No runtime probe was authorized; all findings are
source-verified or explicitly unverifiable.

## WLF-01 (Medium) — `yield.ts#waterStress` is advisory and does not reduce yield

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/yield.ts#waterStress` (line 180) →
  `#waterStressFactor` (line 94); documented in `lat.md/crops.md:35` and
  `src/farmbench/validity/authority-map.ts:136-140`.
- **Why:** the prompt expects `waterStress` and `etDeficitYieldFactor` to both
  reduce yield. In production only `etDeficitYieldFactor` (line 308) is applied;
  `waterStress` is a published legacy calculator with no production caller. A
  test that asserts a yield drop by calling `waterStress` would be testing a
  helper that never runs in the game.
- **Exact fix:** either wire `waterStressFactor` into a live path (not
  recommended, it duplicates the ET path) or update the prompt/test to assert
  on `etDeficitYieldFactor` with `WATER_STRESS_KY` and on
  `agronomy.ts#waterStressKyDiagnostics`.
- **Regression (positive):** a planted crop under severe ET deficit has a lower
  harvested yield than the same crop at full ET, and the field status shows the
  matching KY stage.
- **Regression (negative):** a well-watered field has `etDeficitYieldFactor`
  ≈ 1 and an unchanged hash.

## WLF-02 (Low) — `soil.ts#waterStress` is a depletion read, not a yield multiplier

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/soil.ts#waterStress` (line 667);
  consumers `src/farmbench/engine/automation.ts:544` and
  `src/farmbench/tools/registry/observability.ts:872-883`.
- **Why:** the prompt lists it as a yield stress. It is a 0..1 soil-water
  depletion index used for automation and display, so citing it as the yield
  authority is misleading.
- **Exact fix:** cite `src/farmbench/engine/yield.ts#etDeficitYieldFactor` for
  yield stress and keep `soil.ts#waterStress` only as the soil-moisture read.
- **Regression (positive):** the observability water-stress index matches
  `waterStress(field.soil) * 1000`.
- **Regression (negative):** changing the display index does not change yield.

## WLF-03 (Low) — Dryland profitability is not verifiable from source

- **Evidence class:** unverifiable without runtime.
- **File/symbol:** n/a (economic outcome).
- **Why:** the prompt asks whether a dryland year is survivable or every path
  is a dead end. Static inspection proves tools exist but cannot prove a
  profitable path.
- **Exact fix:** authorize a seeded dryland scenario run and report terminal
  NAV, insurance indemnities and water-right draw.
- **Regression (positive):** the run reaches the end of the year with a
  recorded terminal NAV and at least one completed harvest or paid prevented-planting claim.
- **Regression (negative):** a positive-NAV run must not be driven by hidden
  truth (verify via the published-status tools only).
