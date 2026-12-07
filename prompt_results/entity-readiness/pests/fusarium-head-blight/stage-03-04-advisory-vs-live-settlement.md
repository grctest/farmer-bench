# Fusarium head blight — stages 3–4: advisory-vs-live separation and live settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 3 — The advisory-only trap

**Verdict: partially functional.** The prompt's blanket premise is stale for `pestDegreeDayPressure` and `pestLossBand`.

| Helper | Live callers (non-test) | Classification | Source | Class |
|---|---|---|---|---|
| `pestDegreeDayPressure` | `pestForecastAlerts` (`observe-alerts.ts:1930`), advisory forecast (`field-work-advisory.ts:232`) | observation/advisory only | `pests.ts:905` | source-verified |
| `pestDailyGrowth` | none | dead helper | `pests.ts:1062` | source-verified |
| `pestLossBand` | `pestTreatmentDecision` (`pests.ts:1003`), `pestSettlementEconomics` (`pests.ts:730`) | live via decision/settlement economics | `pests.ts:1132` | source-verified |
| `projectResistanceTrajectory` | none in production | advisory-only | `pests.ts:1192` | source-verified |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:684`), `pestEpidemiologyAdvice` (`field-work-advisory.ts:176`), `info-economy.ts:707` | live for alerts/advisory | `pests.ts:963` | source-verified |

**Does the 0.3 maximum loss reach grain grade and `mycotoxinRiskIndex`?**

| Mechanism | Finding | Source | Class |
|---|---|---|---|
| Grain grade | Yes. `fusariumTimingAdjustment` returns `sample` at pressure ≥ 0.5, `US No. 3` at ≥ 0.25; grade flows into `diseaseGrade`→`combinedGrade`→lot grade | `crop-quality.ts:1964-1989`, `crop-completion-harvest.ts:966-978`, `:1170-1176` | source-verified |
| `mycotoxinRiskIndex` (barley) | Yes. `donRiskPct = round(diseasePressure*100)`; `mycotoxinRiskIndex` reads `lot.donRiskPct` | `crop-completion-harvest.ts:973-974`, `drying.ts:918-960` | source-verified |
| `mycotoxinRiskIndex` (winter wheat) | **No.** `donRiskPct` is only set for barley; winter wheat lots carry none, so the index cannot reflect head-blight risk | `crop-completion-harvest.ts:973` | source-verified (finding FB-1) |
| The literal 0.3 `maxYieldLossPct` | **Not consumed** by the head-timing curve, which is hardcoded (`1-p*0.1`, `0.7-0.1p`, `0.88`, `0.6`) | `crop-quality.ts:1973-1988` | source-verified (finding FB-3) |

## Stage 4 — Live settlement path

**Verdict: fully functional for the wheat/barley pressure→lot channel (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `advancePestPressure` from agronomy | inside `pestPressureComponents` every tick | `agronomy.ts:924`, `:1596` | source-verified |
| `diseaseInfectionPressure` via crop-zones | `cropWeatherStress` | `crop-zones.ts:1648` | source-verified |
| Persisted telemetry | `infectionPressure`, `leafWetnessHours` | `agronomy.ts:1973-1974` | source-verified |
| Wheat/barley harvest branch | `diseasePressure = infectionPressure * wetnessShare`; `fusariumTimingAdjustment` | `crop-completion-harvest.ts:936-979` | source-verified |
| Value factor applied | `diseaseFactor` in `settledValueFactor` | `crop-completion-harvest.ts:1254-1266` | source-verified |
| `sclerotiniaDiseasePressure` | not used for wheat/barley (only dry_bean/sunflower) | `crop-completion-harvest.ts:1029-1052` | source-verified |

The wheat/barley branch reads `PEST_PROFILES['fusarium_head_blight']` directly for the wetness threshold (`:950-959`), so it does not depend on the harvest-stage profile gate (unlike soybean white mould).
