# White mould — stages 3–4: advisory-vs-live separation and live settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 3 — The advisory-only trap

**Verdict: partially functional.** The prompt's blanket premise ("these have no production callers") is **stale** for two of the five helpers; correct for the rest.

| Helper | Live callers (excluding tests) | Classification | Source | Class |
|---|---|---|---|---|
| `pestDegreeDayPressure` | `pestForecastAlerts` (observation-only forecast) at `observe-alerts.ts:1930`; advisory forecast at `field-work-advisory.ts:232` | advisory/observation only — **not** settlement | `pests.ts:905` | source-verified |
| `pestDailyGrowth` | **none** | dead helper | `pests.ts:1062` | source-verified |
| `pestLossBand` | `pestTreatmentDecision` (`pests.ts:1003`) and `pestSettlementEconomics` (`pests.ts:730`) | live via settlement-economics and decision | `pests.ts:1132` | source-verified |
| `projectResistanceTrajectory` | **none** in production (hypothetical multi-season calculator) | advisory-only | `pests.ts:1192` | source-verified |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:684`), `pestEpidemiologyAdvice` (`field-work-advisory.ts:176`), `info-economy.ts:707` | live for alerts/advisory | `pests.ts:963` | source-verified |

For `white_mould` specifically: `sclerotiniaDiseasePressure` has a separate live settlement path, but **only for `dry_bean`/`sunflower`** (`crop-completion-harvest.ts:1029-1052`), not soybean. Soybean white mould settles through the generic corn/soybean infection branch (`crop-completion-harvest.ts:1004-1028`), so the prompt's note "sclerotinia pressure has a separate live path in crop completion" is true as a fact about sclerotinia but does **not** describe white mould's settlement.

An audit that credits `pestDegreeDayPressure`/`pestDailyGrowth`/`projectResistanceTrajectory` as working loss or resistance settlement would be wrong; an audit that says the live white-mould path exists through `infectionPressure`→`diseaseFactor` is correct.

## Stage 4 — Live settlement path

**Verdict: fully functional for the pressure→lot channel (source-verified); no white-mould-specific timing gate.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `advancePestPressure` called from agronomy | used inside `pestPressureComponents`, invoked every field tick | `agronomy.ts:924`, `agronomy.ts:1596` | source-verified |
| `diseaseInfectionPressure` via crop-zones | `cropWeatherStress` computes `infectionPressure` | `crop-zones.ts:1648` | source-verified |
| Telemetry persisted | stand `infectionPressure` + `leafWetnessHours` written when > 0 | `agronomy.ts:1973-1974`, `withStandTelemetry` `crop-zones.ts:1534` | source-verified |
| Quality mutation | `diseaseFactor = (…)*(1+0.5*infectionPressure)` folded into `fieldPestQuality` → `pestQuality: pestQ` → `advanceFieldCrop` | `agronomy.ts:1662-1669`, `agronomy.ts:2026` | source-verified |
| Harvest settlement | soybean branch: `diseasePressure = stand.infectionPressure`; `diseaseFactor = diseaseSeverityYieldFactor(pressure, profile?.maxYieldLossPct)` | `crop-completion-harvest.ts:1004-1027` | source-verified |
| Factor applied to lot value | `settledValueFactor` includes `diseaseFactor` | `crop-completion-harvest.ts:1254-1266` | source-verified |
| `sclerotiniaDiseasePressure` for white mould | **not applicable** (soybean branch never calls it) | `crop-completion-harvest.ts:1029` | source-verified |

Caveat (see finding WM-3): at harvest the stand stage is typically `mature`, which is outside `white_mould.susceptibleStages`. Unless a `field.cropQuality.settledPestProfileId` was stamped earlier in the season (it is retained once set), `profileForCropState` returns no disease profile and `diseaseSeverityYieldFactor` falls back to its default `maxLoss=0.25` (`yield.ts:455`) instead of the published `0.22`. A persisted id naming a non-disease profile also leaves the disease profile undefined. The loss still applies through `quality.quantityFactor` accumulated in-season, so it is not a total miss, but the published band is not guaranteed at settlement.
