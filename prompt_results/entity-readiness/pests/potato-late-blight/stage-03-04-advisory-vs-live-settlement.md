# Potato late blight — stages 3–4: advisory-vs-live separation and live settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 3 — The advisory-only trap

**Verdict: partially functional.** Premise stale for `pestDegreeDayPressure` and `pestLossBand`.

| Helper | Live callers (non-test) | Classification | Source | Class |
|---|---|---|---|---|
| `pestDegreeDayPressure` | `pestForecastAlerts` (`observe-alerts.ts:1930`), advisory forecast (`field-work-advisory.ts:232`) | observation/advisory only | `pests.ts:905` | source-verified |
| `pestDailyGrowth` | none | dead helper | `pests.ts:1062` | source-verified |
| `pestLossBand` | `pestTreatmentDecision` (`pests.ts:1003`), `pestSettlementEconomics` (`pests.ts:730`) | live via decision/settlement economics | `pests.ts:1132` | source-verified |
| `projectResistanceTrajectory` | none in production | advisory-only | `pests.ts:1192` | source-verified |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:684`), `pestEpidemiologyAdvice` (`field-work-advisory.ts:176`), `info-economy.ts:707` | live for alerts/advisory | `pests.ts:963` | source-verified |

**First-match infection path.** The prompt states the potato infection path precedes the provisional PVY and blackleg entries. Confirmed at `pests.ts:537-560` and by the comment at `pests.ts:437-441` ("Appended after late blight so the first-match infection-pressure path for potato keeps the existing blight profile"). Provisional profiles are excluded from settlement (`pests.ts:544-546`). Correct.

## Stage 4 — Live settlement path

**Verdict: partially functional.** The live path exists but is driven by `potatoBlightPressure`, not the profile's degree-day/wetness infection pressure.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `advancePestPressure` from agronomy | inside `pestPressureComponents` | `agronomy.ts:924`, `:1596` | source-verified |
| `diseaseInfectionPressure` via crop-zones | `cropWeatherStress` → stand `infectionPressure` | `crop-zones.ts:1648`, `agronomy.ts:1973` | source-verified |
| infection pressure → quality | `diseaseFactor=(…)*(1+0.5*infectionPressure)` in `fieldPestQuality` | `agronomy.ts:1662-1669` | source-verified |
| Primary blight pressure | `potatoBlightPressure(...)` persisted at Night into `cropQuality.blightPressure` | `agronomy.ts:1485-1514`, `crop-quality.ts:63` | source-verified |
| Blight quality haircut | `potatoBlightQuality(blightPressure)` (`1-0.6p`) multiplies `pestQ` | `crop-quality.ts:106`, `agronomy.ts:1675-1677` | source-verified |
| Harvest settlement | potato branch: `blightPressure = cropQuality.blightPressure ?? (1-cumulativeQuality)` (+ solanaceous successor); `potatoBlightProtectantWindow`; `potatoBlightTimingAdjustment` | `crop-completion-harvest.ts:980-1003`, `:921-935` | source-verified |
| Curing / grade | `potatoCureOutcome` with `blightPressure` | `crop-quality.ts:913-934` | source-verified |
| Value factor applied | `diseaseFactor` in `settledValueFactor` | `crop-completion-harvest.ts:1254-1266` | source-verified |
| Profile thresholds used by settlement | **No** — `potatoBlightPressure` ignores `degreeDayThreshold:320` and `leafWetnessThresholdHours:10` | `crop-quality.ts:63-102` | source-verified (PB-1) |

So two pressure channels run in parallel: the profile-based degree-day/wetness infection pressure (feeds stand quality, and is the fallback when `blightPressure` is absent), and the weather-envelope blight model (feeds the primary grade/timing/cure settlement). The audit's "first-match infection path" is real, but it is not the settlement authority for late blight.
