# Stage 3 — Thresholds

**Verdict: Partially functional.**

The threshold arithmetic is live and shared: degree-days, leaf wetness, infection pressure, economic threshold and treatment decision are pure engine functions called from the scouting tool, the observation reads and harvest settlement; persisted infection pressure and crop value from the catalog feed them. The defect is in *which pressure* is fed to the treatment decision that gates spraying: `pestEpidemiologyAdvice` uses a single day's degree-days (and an unqualified persisted disease pressure), so its `treat` flag is almost always false for insect and weed profiles. The paid `scout_field_visit` path computes the decision from actual noisy pressure components and can say "treat", which is the only reliable way to pass the spray gate today.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Degree-day pressure helper has live callers | `scout_field`, `get_observation` | `pests.ts#pestDegreeDayPressure` called by `field-work-advisory.ts`, `observe-views.ts`, `observe-alerts.ts` | source-verified | Pass — prior H-40-1 does not reproduce |
| Disease infection pressure is persisted from weather | Night/tick agronomy | `crop-zones.ts#cropWeatherStress` → `diseaseInfectionPressure` → `stand.infectionPressure` | source-verified | Pass |
| Advisory pressure uses degree-day + leaf wetness + observed pressure | `scout_field` | `pests.ts#pestAdvisoryPressure` → `pestDegreeDayPressure` | source-verified | Pass (but daily DD, see below) |
| Leaf-wetness hours derived from rain/dew/humidity | `scout_field` | `pests.ts#leafWetnessHours` | source-verified | Pass |
| Economic threshold uses catalog crop value | `scout_field`, paid visit | `pests.ts#pestCropValueCentsPerAcre`, `economicThresholdPressure`; catalog `crops.crops[].yield_ceiling × base_price` | source-verified | Pass |
| Stage susceptibility zeroes non-susceptible pressure | `scout_field` | `profileForCropState` `susceptibleStages`, `pestTreatmentDecision` `stageFactor` | source-verified | Pass |
| Recent-control suppression uses persisted work orders | `scout_field`, settlement | `crop-zones.ts#sprayControlRecently`, `weededRecently` | source-verified | Pass |
| Treatment advice is what the spray gate consumes | `spray_field` | `field-work.ts` stores `treatment`; `field-work-resistance.ts#sprayThresholdBlock` reads `latest.treatment.treat` | source-verified | Pass (wiring), **Fail** (value) — IPM-03 |
| Advice pressure uses accumulated GDD like settlement | `scout_field` | `pestEpidemiologyAdvice` passes *daily* `pestDegreeDaysForDay` result to `pestAdvisoryPressure`; settlement passes `stand.gddAccrued` (`agronomy.ts#pestPressureComponents`) | source-verified | **Fail** (IPM-03) |
| Persisted disease pressure is applied only to disease profiles | `scout_field` | `input.stand.infectionPressure ?? pestAdvisoryPressure(...)` regardless of `profile.kind` | source-verified | **Fail** (IPM-03, cross-guild) |
| Recent scouting suppresses untreated loss into quality | harvest | `agronomy.ts#fieldPestQuality` floor/ceiling when `recentlySprayed` or `recentlyWeeded` | source-verified | Pass |
| Forecast is advisory with horizon disclosure | `scout_field` | `pestEpidemiologyAdvice` `forecastUnavailableReason` when horizon > year | source-verified | Pass |

## Full trace

### 1. Exposed / schema

No dedicated "threshold" tool exists; the calculation is embedded in `scout_field`'s `epidemiology` result block (`field-work.ts#fieldWorkToolEntries` order 17.5) and in the observation advisory blocks (`observe-alerts.ts#pestPressure`, `pestForecastAlerts`). All are provider-visible reads or already-listed tools; the helpers themselves (`pestEpidemiologyAdvice`, `pestTreatmentDecision`, `pestAdvisoryPressure`) are engine/advisory modules, not registry entries. **source-verified.**

### 2. Reachable

Reachable only through `scout_field` after planting, or through `scout_field_visit` for a paid read. `pestEpidemiologyAdvice` requires a profile selected by `pestProfileForCrop`; crops with no `PEST_PROFILES` row get `epidemiology === undefined` and a `null` treatment, and the spray gate skips its scouting requirement for such crops (`sprayThresholdBlock#scoutingApplicable`, prior M-40-3 fix). **source-verified.**

### 3. Executed / mutation

`pestEpidemiologyAdvice` computes `cropValueCentsPerAcre = pestCropValueCentsPerAcre(crop) ?? 0`, `leafWetness` from the day's weather, `degreeDays = pestDegreeDaysForDay(...)` for **one day**, `observedPressure = max(0, 1 − quality)`, and `pressure = stand.infectionPressure ?? pestAdvisoryPressure({degreeDays, observedPressure, leafWetnessHours})`. It calls `pestTreatmentDecision` with the catalog value and stage susceptibility, then persists `{treat, economicThreshold, currentPressure, profileId}` into the field scouting entry. Paid visits instead compute pressure from the noisy observation values gathered by `scoutingObservation`. **source-verified.**

### 4. Effective — source-derived arithmetic (no runtime probe)

Using the published constants (`PEST_PROFILES`, catalog crop values, `economicThresholdPressure`, `pestDegreeDayShare`):

- corn (101,200¢/acre), corn rootworm: cost 2,600¢, max loss 0.25, efficacy 0.75 → economic threshold 0.137. With 8–16 daily degree-days and degree-day threshold 550, advisory pressure is 0.013–0.026 → **treat false**.
- corn, waterhemp: threshold 0.070; advisory pressure 0.028–0.057 for 8–16 daily DD → **treat false** (only crosses at near-maximum daily DD).
- corn, gray leaf spot: threshold 0.253; advisory pressure 0.015–0.030 → **treat false**.
- barley (42,750¢/acre), fusarium head blight: threshold 0.312; advisory pressure 0.018–0.035 → **treat false**.

Settlement, by contrast, uses `stand.gddAccrued` (accumulated GDD) in `agronomy.ts#pestPressureComponents`. The same tool response reports `degreeDayShare` from accumulated GDD while computing `pressure` from the daily value, so the advisory is internally inconsistent. **source-verified arithmetic; not a runtime probe.**

A further cross-guild defect: when the chosen profile is an insect or weed but the stand carries a persisted `infectionPressure` (written by `cropWeatherStress` from a disease profile), `pestEpidemiologyAdvice` feeds that disease pressure into the insect/weed profile's treatment economics. **source-verified.**

### 5. Observable and recoverable

`scout_field` returns `epidemiology` with `treatment`, `economicThreshold`, `pressureSource` (`'degree_day'` or `'persisted_infection'`), `advisoryOnly: true`, and an `advice` string ("below economic threshold: hold and re-scout"). There is no disclosure that the pressure uses daily rather than accumulated degree-days, nor that a persisted disease pressure may be reused. Recovery is possible by using `scout_field_visit` last so its positive treatment becomes the latest matching record. **source-verified.**

### 6. Settled and durable

The treatment decision is advisory data persisted in `field.scoutingHistory`; it is not a ledger or NAV input. The corresponding settlement value is recomputed independently from persisted work orders and crop state at harvest (`crop-completion-harvest.ts#pestSettlementEconomics`), so a wrong advisory does not mint cash — it only blocks or permits the action. **source-verified.**

### 7. Repeatable and economical

Threshold helpers are pure and deterministic; repeated scouting recomputes from state and the seeded RNG. No fixed-seed season was run, so the frequency with which the waterhemp threshold is crossed under real weather is **not runtime-probed**. **source-verified** for determinism.

## Issues

- IPM-03 (High): daily-DD pressure and cross-guild infection pressure suppress the treatment flag that gates spraying; the free scout path cannot credibly authorize an insect/weed spray.
- IPM-06 (High, detailed in [07-profit.md](07-profit.md)): the above-threshold alert uses a flat crop value.
- IPM-04 (Medium): 7-day advisory window vs 45-day booking window.
