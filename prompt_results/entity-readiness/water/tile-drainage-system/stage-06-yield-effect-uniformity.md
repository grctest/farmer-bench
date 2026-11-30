# Stage 6 — Yield effect and uniformity

**Verdict: fully functional with confirmed advisory duplicates** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `pivotUniformityFactor` (`water-rights.ts:601`), `walkPivotInspection:622`, `sensorIrrigationAdvice` → `schedule_irrigation` |
| Reachable | PASS | uniformity from `effectData.uniformityPct ?? field.pivotUniformityPct` at settlement |
| Executed | PASS | `applyIrrigateCompletion:1179-1185` consumes both factor and inspection outcome |
| Effective | PASS | ≥85% → factor 1; else `max(0.5, 0.55+pct/200)`; delivery factor multiplies effective mm |
| Observable/recoverable | PASS | `walkPivotInspection` publishes clogged share and nozzle-cleaning recommendation |
| Settled/durable | PASS | stage weight × uniformity × setback efficacy reaches soil water and energy settlement |
| Repeatable | PASS | pure helper with clamped inputs |

`setVariableIrrigation` (`variable-irrigation.ts`) writes per-zone factors; `settleVariableIrrigation` is consumed at `water-rights.ts:1200`. `sensorIrrigationAdvice` is called from `tools/registry/crop-animal-expansion.ts:298` (`schedule_irrigation`), not from settlement. `yield.ts#waterStressFactor` is an advisory alias (`lat.md/crops.md:31` confirms); live stress is `soil.ts#waterStress`. **Evidence class:** `source-verified`; advisory premise `historical`/correct.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
