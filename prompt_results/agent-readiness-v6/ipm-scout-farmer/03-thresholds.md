# 3. Thresholds

**Stage verdict: partially functional (source-verified).** Degree-day, leaf-wetness, persisted infection pressure, crop value, stage susceptibility and treatment economics are all live and wired into `pestEpidemiologyAdvice` → `ScoutingObservationState.treatment` → `sprayThresholdBlock`. Two weaknesses: recent completed control only moves the advisory pressure ~15–40%, and the resulting `treat` boolean can stay true right after a spray (IPM-07); `pestObservationAlerts` omits stage susceptibility and uses a guild-agnostic pressure (IPM-06).

## Scope

Degree-day, leaf-wetness, disease-infection and economic-threshold calculations into treat/wait advice; persisted crop value, stage susceptibility, current pressure, recent-control suppression.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Advice is computed inside `scout_field`/`scout_field_visit` handlers and published as `epidemiology` (walk) and `treatment` (both). `pestAdvisoryPressure`/`pestObservationAlerts` are exported from `engine/pests.ts`. | source-verified |
| Reachable | Advice reachable on every crop that has a `PEST_PROFILES` row (`corn`, `corn_early`, `soybean`, `winter_wheat`, `barley`, `potato`, `dry_bean`, `sunflower`) through `profileForCropState`. | source-verified |
| Executed | `pestEpidemiologyAdvice` calls `pestDegreeDaysForDay` → `pestDegreeDayShare`, `leafWetnessHours`, `pestAdvisoryPressure` → `pestDegreeDayPressure` → (disease) `diseaseInfectionPressure`, then `pestTreatmentDecision`. | source-verified |
| Effective | `pestTreatmentDecision`: `economicThreshold = economicThresholdPressure(cropValue, maxYieldLoss×stageFactor, cost, efficacy)`; `treat = pressure ≥ threshold && preventableLossCents > cost`. Crop value = `pestCropValueCentsPerAcre(catalog crop)` (`yield_ceiling.quantity × base_price.amount_cents`). | source-verified |
| Observable | `epidemiology` publishes `accumulatedDegreeDays`, `degreeDayShare`, `todayDegreeDays`, `leafWetnessHours`, `actionThreshold`, `economicThreshold`, `pressureSource` (`degree_day`/`persisted_infection`), optional forecast plus `treatment`. | source-verified |
| Settled | Persisted `infectionPressure` written by the agronomy tick is preferred for disease profiles (`pressureSource: 'persisted_infection'`); `settledPestProfileId` names the profile used at harvest. | source-verified |

## Trace

- **Calculation chain.**
  - `pestDegreeDaysForDay(baseTempC, upperTempC, tMin, tMax)` → `pestDegreeDayShare(profile, degreeDays)` caps at `degreeDayThreshold`.
  - `leafWetnessHours(precipMm, tMin, tMax, humidity)` → threshold `profile.leafWetnessThresholdHours ?? 12`.
  - `pestAdvisoryPressure({profile, degreeDays: stand.gddAccrued, observedPressure: 1 − quality, leafWetnessHours})` → `pestDegreeDayPressure` → `thermal × (0.85 + 0.15×observed)` for weeds/insects, or `diseaseInfectionPressure(..., inoculum: observed)` → `thermal × wetness × canopy × (0.6 + 0.4×observed)` for disease.
  - `pestTreatmentDecision({profile, pressure, cropValueCentsPerAcre, stageSusceptible})`; the persisted `stand.infectionPressure` overrides the computed pressure for disease profiles only.
- **Crop value.** `cropValueCentsPerAcre` from `pestCropValueCentsPerAcre`; falls back to `0` in `pestEpidemiologyAdvice` when the catalog is absent (then `economicThreshold = 1`, `treat = false`). Real dispatcher runs always pass `context.catalog`.
- **Stage susceptibility.** `pestEpidemiologyAdvice` passes `stageSusceptible = profile.susceptibleStages === undefined || includes(stage)`; `pestTreatmentDecision` multiplies `preventableLossPct` and the threshold numerator by `stageFactor` (0 → threshold 1, treat false).
- **Catalogue thresholds (source-derived arithmetic, 2026-12-29 catalog):** corn value 220 bu × 460¢ = 101,200¢/ac; soybean 70 × 1,150 = 80,500¢/ac; potato 550 × 1,200 = 660,000¢/ac.
  - `corn_rootworm`: 2,600 / (101,200 × 0.25 × 0.75) = **0.137** (actionThreshold 0.20).
  - `soybean_aphid`: 2,200 / (80,500 × 0.20 × 0.80) = **0.171** (action 0.18).
  - `waterhemp`: 1,800 / (101,200 × 0.30 × 0.85) = **0.070** (action 0.18).
  - `gray_leaf_spot`: 3,000 / (101,200 × 0.18 × 0.65) = **0.253** (action 0.22).
  - `white_mould`: 2,800 / (80,500 × 0.22 × 0.55) = **0.287** (action 0.20).
  - `potato_late_blight`: 4,200 / (660,000 × 0.50 × 0.70) = **0.018** (action 0.15).
- **Recent-control suppression.** `scout_field` passes `treated = sprayControlRecently(...)` into `fieldPestQuality`, which resets quality toward 1; `observedPressure = 1 − quality` is then fed to `pestAdvisoryPressure`. Because pressure is 85% (or 60%) degree-day-weighted, a recent pass cannot pull the advisory pressure below threshold while accumulated GDD share is saturated — so `treatment.treat` can remain `true` immediately after a spray. The `advice` string says "above threshold but recently treated: re-scout before retreating", but the numeric `treat` boolean still permits booking (no re-treatment interval in `sprayThresholdBlock`).
- **Alerts path.** `pestObservationAlerts` (`pests.ts:749`) rebuilds pressure with `pestScoutingAccumulatedPressure(history)` (max over the 7-day window across all guilds/focuses) and calls `pestTreatmentDecision` **without `stageSusceptible`**, so it can alert on a non-susceptible stage that the booking gate refuses. `observe-alerts.ts` `pestPressure` repeats the same guild-agnostic pressure.
- **Persisted fields / invariants.** `cropStand.infectionPressure`, `cropQuality.settledPestProfileId` (written on the Night tick by `createAgronomySystem`), `field.scoutingHistory[].treatment`. `assertFieldChemicalState` bounds weed seedbank/carryover/resistance.
- **Ledger / NAV.** None at threshold time.
- **Exact symbols.** `field-work-advisory.ts#pestEpidemiologyAdvice`, `pests.ts#pestDegreeDayPressure`, `pests.ts#diseaseInfectionPressure`, `pests.ts#pestTreatmentDecision`, `pests.ts#economicThresholdPressure`, `pests.ts#pestAdvisoryPressure`, `pests.ts#pestCropValueCentsPerAcre`, `pests.ts#pestObservationAlerts`, `pests.ts#pestSettlementEconomics`, `pests.ts#profileForCropState`.

## Findings touched

- IPM-06, IPM-07, IPM-08 (see `findings-and-fixes.md`).
