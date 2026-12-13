# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `harvest_crop`; Night passes; `hold_flowers` |
| Handler | `flowerHarvestGrade`/`evaluateFlowerQuality`/`advanceFlowerQuality` (`src/farmbench/engine/flower-quality.ts`); `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts`) |
| Engine mutation | Grade ladder indexed over `FLOWER_GRADES`; vase life and turgor decrease, damage increases monotonically |
| Clamps | `clamp(cumulativeQuality, 0, 1)`; stress deductions; turgor 20..100 at harvest, 0..100 in storage; damage 0..100; `remainingVaseLifeDays >= 0`; decay per day bounded by `(1 + temperaturePenalty + humidityPenalty) × spoilage` with spoilage clamped 1..2 |
| Integer quantities | Bunch quantity rounded to a safe integer; grade is one of four ordered labels; storage `keep = (1 − appliedLoss)/(1 − previousLoss)` bounded and `appliedLoss` clamped to 0.05 per downgrade step |
| Downgrade thresholds | `remaining < 65%` or damage ≥ 25 → at least b; `< 35%` or damage ≥ 45 → at least c; `remaining ≤ 0` or damage ≥ 75 → cull |
| Persisted before/after | florist_a at 7 vase days → after warm nights florist_b/c/cull with quantity shrink |
| Exact source symbol | `advanceFlowerQuality`, `evaluateFlowerQuality` |
| Evidence class | source-verified |

Warm/dry holding always increases decay; cool holding at 3.5 °C / 92.5 % RH minimises the temperature and humidity penalties. There is no arbitrary reset: only a new cut creates a fresh snapshot.
