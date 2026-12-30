# Gate 3 — Progressive and bounded

## Scope

Prove that GDD shortfall, crusting, sugar loss, tare rise, freeze/rot loss and value-factor decay progress under explicit bounds and integer quantities. All numbers below are source-derived, not runtime-probed.

## Trace tuple

| Mechanism | Progression rule (source) | Bounds / clamps | Exact symbols | Evidence |
|---|---|---|---|---|
| Late planting → GDD shortfall | `calibratedPlantingYieldFactor('sugar_beet', janDay)` = `1 − (janDay − 111 + 1) × 0.008` for `janDay ≥ 111`, then × `0.7` when `janDay > 130` (`FINAL_PLANTING_VOID_FACTOR`) | Factor floored at 0; `days` integer | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.sugar_beet`, `#calibratedPlantingYieldFactor`, `#finalPlantingCoverage` | `source-verified` |
| Thermal time | `gddTarget 1550` at base 4.4 / upper 30 °C; GDD only accrues while trafficable and thermal gate open | GDD clamped to target; stage ladder `emergence → vegetative → flowering → grain_fill → mature` fractions | `phenology.ts#stageForStandGdd`, `#advanceCropStandTick`; `sugar_beet.json` | `source-verified` / `committed-artifact` |
| Crusting emergence | `crustingEmergenceLossFraction(rain48hMm, texture)` reduces `physicalQuality` and the planted population | Fraction bounded 0..1; crusting loss only on crusting events | `timing-curves.ts#crustingEmergenceLossFraction`; `crop-zones.ts#cropWeatherStress` | `source-verified` |
| Frost kill | `FROST_CROP_HARDINESS_C.sugar_beet = 2`; graded damage below 2 °C, stand kill at/near −0.2 °C via `frostKillFactor` | `cumulativeQuality ≤ 0.02`, `stage:'failed'` | `weather.ts#FROST_CROP_HARDINESS_C`, `crop-kill-gates.ts#evaluateCropKillGates` | `source-verified` |
| Harvest delay → sugar/tare | `sugarContentPct = clamp(16.5 + (quality − 0.8)·8 − max(0,N−150)·0.008 − max(0,delay−14)·0.05, 11, 21)`; `tarePct = clamp(6 + max(0,water−0.6)·20 + max(0,delay−10)·0.15, 4, 20)` | Sugar 11–21 %, tare 4–20 %; 14-day sugar grace / 10-day tare grace | `crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`, `#sugarBeetQuality` | `source-verified` |
| Grade / value factor bands | US No. 1: ≥16 % sugar and ≤10 % tare; US No. 2: ≥14 % and ≤14 %; else `sample`; `valueFactor = clamp(1 + 0.03·(sugar−16.5) − 0.006·max(0,tare−6), 0.75, 1.2)` | Factor 0.75–1.2 | `crop-quality.ts#sugarBeetGradeForMeasuredQuality`, `#sugarBeetValueFactorForMeasuredQuality` | `source-verified` |
| Tare → harvested quantity | `quantityFactor = 1 − tarePct/100`; `harvestToInventory` rounds to an integer lot quantity | 1–20 % mass removed; `Number.isSafeInteger` guard | `crop-quality.ts#harvestQualityOverlay`; `harvest.ts#harvestToInventory` | `source-verified` |
| Clamp monthly loss | `idealMonthlyLoss = clamp((1−storability)·30, 0.01, 0.12)`, `monthlyLoss = clamp(ideal × cellar/condition/ventilation × clampMultiplier, 0.01, 0.6)`; `targetLoss = clamp(1 − (1−monthlyLoss)^(elapsed/30), 0, 0.95)` | `clampMultiplier`: protected 1, warm 1.8, wet 2.4, frozen 3; total loss ≤ 95 %; structure condition and `ventilationOn:false` ×1.5 | `crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `#advanceStoredCropQuality` | `source-verified` |
| Clamp sugar/tare decay | `nextSugar = clamp(sugar − elapsed_days·0.015·mult, 11, 21)`, `nextTare = clamp(tare + elapsed_days·0.010·mult, 4, 20)`, `elapsed_days = min(elapsed, 90)`; `qualityKeep = clamp(afterFactor / beforeFactor, 0.6, 1)` | Sugar/tare band clamps; value factor ratio 0.6–1; decay capped at 90 days | `crop-quality.ts#advanceStoredCropQuality` | `source-verified` |
| Frost exposure of an unprotected clamp | `rootFrostExposureLossPct(tMinC, false) = clamp(−tMinC × 0.005, 0, 0.05)` | ≤ 5 % per night; 0 when protected or `tMinC ≥ 0` | `crop-quality.ts#rootFrostExposureLossPct` | `source-verified` |
| Storage dock at sale | `rootStorageSettlementDock = max(storageLossPct, conditionDock + rotShare)` clamped 0..0.6; `conditionDock` frozen 0.10 / wet 0.07 / warm 0.04 | 0–60 %; applied as a `min` cap against the grade quote | `market-sale-paths.ts#rootStorageSettlementDock` | `source-verified` |
| Holding-window clock | `elapsed = (yearIndex − storedYearIndex)·365 + day − storedDay`; catalog window `round((240+720)/48) = 20` days, clamped 10–30 | `exceeded = isRoot && elapsed > windowDays`; alert only (no hard sale gate) | `crop-quality.ts#rootHoldingDays`, `#rootHoldingWindowStatus` | `source-verified` |

## Worked source-derived bounds

- Late planting Apr 30 (Jan day ~120): factor `1 − 10×0.008 = 0.92`; May 10 (day 130): `0.84`; after day 130 × `0.7` (`0.588` at day 131).
- A stand with `quality 0.6`, soil N 150, water 0.55, delay 21: sugar `16.5 − 1.6 − 0.35 = 14.55 %`, tare `6 + 0 + 1.65 = 7.65 %` → US No. 2, value factor `≈0.91`.
- Clamp: storability 0.92 → ideal monthly loss 2.4 %; warm (×1.8) over 30 days = 4.32 %; wet (×2.4) = 5.76 %; frozen (×3) = 7.2 %; at 90 days the sugar decay is `90×0.015×3 = 4.05 pts` under frozen, tare `+2.7 pts`, with `qualityKeep` bounded ≥ 0.6.
- A 10 % clamp loss currently produces `0.9 × (1 − 0.10) = 0.81` of initial revenue due to the double charge (F-06).
- Frost night at −4 °C: loss `−(−4)×0.005 = 2 %` (≤ 5 % cap); at −8 °C: `4 %`.

## Verdict

Bounded and progressive for planting, crusting, frost, sugar/tare, clamp decay and storage docks; integer quantities are enforced. Two arithmetic defects remain: the clamp double charge (F-06) and the missing unharvested carry penalty (F-04). Evidence: `source-verified`.
