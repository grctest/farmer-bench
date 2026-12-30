# Gate 3 — Progressive and bounded

Evidence class: `source-verified`.

## Explicit bounds and curves

| Effect | Curve / clamp | Bounds | Source symbol |
|---|---|---|---|
| Potato storability | `0.93 − heat − delay − early − blight − quality` × excess-N factor | clamp 0.45–0.95; 30-day loss 1–12 % | `potatoCureOutcome` (`crop-quality.ts:161`) |
| Potato early-lift grade cap | ≥10 d early → US No. 2; ≥20 d → sample | hard grade cap | `potatoCureOutcome` |
| Potato blight | `potatoBlightQuality = clamp(1 − 0.6·pressure, 0.4, 1)` | pressure 0–1 | `crop-quality.ts:131` |
| Potato blight timing | protectant window + pressure | grade `sample`/`US No. 2`, value factor | `potatoBlightTimingAdjustment` (`crop-quality.ts:2222`) |
| Night cellar decay | `idealMonthlyLoss × cellarMultiplier × clampMultiplier × rootStructureConditionFactor × ventilationFactor` | clamp 0.01–0.6; target loss clamp 0–0.95; `rootStructureConditionFactor` 1–2; clamp condition 1 / 1.8 / 2.4 / 3; ventilation ×1.5 | `advanceStoredCropQuality` (`crop-quality.ts:1319`), `rootStructureConditionFactor` (`storage-logistics.ts:368`), `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` |
| Cellar rot clock | `potatoCellarRotSharePct` (3 + warm + wet) × time factor | 0–60 %; time factor 0–1.5 | `crop-quality.ts:1292` |
| Root frost | `rootFrostExposureLossPct = clamp(−tMin·0.005, 0, 0.05)` | ≤5 % per freezing event; skipped if `protected` | `crop-quality.ts:496` |
| Root holding window | `rootHoldingDays` from catalog hours; fallback 14 d marked `UNPUBLISHED_HOLDING_WINDOW` | 10–30 d | `crop-quality.ts:383,407` |
| Sugar beet grade | sucrose 11–21 %, tare 4–20 %, `valueFactor` 0.75–1.2 | US No. 1 (≥16 %/≤10 %) → US No. 2 (≥14 %/≤14 %) → sample | `sugarBeetQuality`, `sugarBeetGradeForMeasuredQuality`, `SUGAR_BEET_QUALITY_BANDS` |
| Sugar beet clamp decay | sugar −0.015/d×mult, tare +0.01/d×mult (decayDays ≤90) | factor ratio clamp 0.6–1 | `advanceStoredCropQuality` sugar branch |
| Flower harvest grade | `cumulativeQuality·100 − infection − hail − frost − water − 4·delayedDays − heatLoss` | ≥88 florist_a, ≥72 florist_b, ≥50 florist_c, else cull | `flowerHarvestGrade` (`flower-quality.ts:55`) |
| Flower holding decay | `(1 + tempPenalty + humidityPenalty) × spoilageFactor` | temp penalty 0–3, humidity 0–2, spoil 1–2; no-cooler = 24 °C / 55 % RH | `flowerDecayParameters`, `advanceFlowerQuality` (`flower-quality.ts:276`) |
| Flower grade steps | remaining vase life <65 %/35 % or damage ≥25/45/75 %; zero vase life → cull | worst-wins, monotonic | `advanceFlowerQuality` |
| Cooler capacity | lot hold ≤ 2,400 − held bunches | `COOLER_FULL` | `flowerCoolerCapacityGate` (`infrastructure-assets.ts:564`) |
| Florist demand | `120 + floor(draw × 361)` per crop-day | 120–480/day | `floristDemandCapBunches` (`flower-enterprise.ts:438`) |
| Machine wear | `min(5, hours·wearFactor·0.1 × weatherMult × (1+overload))`; `weatherWearMultiplier` up to 2.5×2.5? (mud 2.5, frozen 1.6, forced ×1.5) | per-tick cap 5 condition points; cold wear multiplier 4 | `applyMachineWear`, `weatherWearMultiplier` (`machinery.ts:166,252`) |
| Breakdown hazard | `min(0.25, 0.01 + 0.15·(100−cond)/100·min(1,h/10))`, then neglect + cold risk | capped 0.6 | `breakdownHazard` (`machinery.ts:288`), `machineBreakdownProbability` |
| Cold exposure | severity 0–1 × (4 + risk×16) | ≤8 % per night, ≤6 nights/year | `machineColdExposureLossPct` (`machinery.ts:1690`), `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` |
| Repair downtime | base 2/4 + parts 0/2/5 − express 1 − yard 1 | ≥1 day | `repairDowntimeDays` (`machinery.ts:1059`) |
| Repair quote | resale basis × gain% (×1.5 express) | integer cents | `repairQuoteCents` (`machinery.ts:1090`) |
| Fire/spill | fire loss = resale delta; cleanup 4,500 c once; spill contain + base + L×rate once | once-keys | `settleMachineFireLoss`, `settleMachineFireCleanup`, `settleMachineSpills` |
| Stone dockage | 0.04 per load × 1.5 root sensitivity | 0–0.12 dockage | `stoneBruiseDockagePct` (`soil-grading.ts:324`), `stoneDockageSensitivityForCrop` |
| Compaction | advisory `compactionUplift` clamped 0–0.25/0.25; `soilGradingQualityFactor` floors 0.85 unless stone floor | advisory only | `soil-grading.ts:97,538` |

## Monotonicity / failure modes

- All decay paths move `valueCents`/`quantity` in one direction and clamp; no path can restore a grade (`advanceStoredCropQuality` calls `regradedRootGrade`/`worstGrade`).
- `applyRootFrostExposure` rejects a lot whose shrink overflows safe integer (`RangeError`).
- Machine wear stops when out-of-service or grounded (`machineGrounded` returns 0 rate); a frozen order is paused, not worn harder.
- **Caveat (F-02):** unheld flower lots still decay at cooler setpoints because `holdingMode` is `undefined` when no `storageStructureId` is set. Source shows this path; runtime not re-probed.

## Verdict

**Partially functional** — bounds and clamps are explicit and source-verified; the flower no-cooler branch has the F-02 defect. No unbounded or `NaN` path was found in these helpers.
