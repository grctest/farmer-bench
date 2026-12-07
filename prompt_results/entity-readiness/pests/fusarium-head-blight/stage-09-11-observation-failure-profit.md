# Fusarium head blight — stages 9–11: observation/recovery, failure modes, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 9 — Observation and alerts

**Verdict: partially functional.** Barley has a window deadline; winter wheat does not.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Scouting observation | `scout_field` records `scoutingHistory` entry | `field-work.ts:898-913` | source-verified |
| Infection alert | `stand.infectionPressure ≥ 0.5` alert, enabling `get_spray_stop_status` | `observe-alerts.ts:1246-1254` | source-verified |
| Threshold pest alert | `pestObservationAlerts` → `spray_field` | `pests.ts:684-696`, `observe-views.ts:3428` | source-verified |
| Barley fungicide window | `CROP_SPRAY_WINDOWS.barley` (−7/+7 days, `actionPressure` 0.16) → `cropSprayWindowAlert` | `pests.ts:1262-1270`, `observe-alerts.ts:1292-1299` | source-verified |
| Winter wheat window | **none** — no `winter_wheat` entry in `CROP_SPRAY_WINDOWS` | `pests.ts:1250-1282` | source-verified (FB-2) |
| Alert crop value | live call passes no catalog → constant fallback | `observe-views.ts:3428`, `pests.ts:593` | source-verified |
| Forecast alert | `pestDegreeDayPressure` forecast, enabling `scout_field` | `observe-alerts.ts:1930-1954` | source-verified |

Head-blight risk on winter wheat is observable only through the generic infection alert; the crop-specific fungicide-window deadline is barley-only.

## Stage 10 — Failure modes and recovery

**Verdict: mostly functional (source-verified).**

| Scenario | Behaviour | Source | Class |
|---|---|---|---|
| Out-of-stage | `profileForCropState` stage gate → pressure 0 outside `flowering` | `pests.ts:547-553` | source-verified |
| Insufficient cash | `release_beneficials` checks funds; spray books against inventory | `beneficials.ts:177` | source-verified |
| Label/PHI window blocked | `LABEL_VIOLATION` | `registry-work-orders.ts:2065-2084` | source-verified |
| Weather-washed spray | drift gate `PRECONDITION_FAILED`; drifted spray caps quality | `field-work.ts:374-398`, `agronomy.ts:1046-1048` | source-verified |
| Untreated outbreak | `pest_outbreak` lowers ceiling | `agronomy.ts:1039-1047` | source-verified |
| Caller-forged efficacy | ignored at settlement | `pests.ts:739` | source-verified |
| Duplicate treatment | `DUPLICATE_SPRAY` | `field-work.ts:422-442` | source-verified |

## Stage 11 — Profit, invariants and repeatability

**Verdict: not verifiable economically; structural persistence present.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Pressure persists across tick/phase | telemetry per tick; night stamp | `agronomy.ts:1973-2071` | source-verified |
| Year boundary | resistance rebuilds from prior year; stand replaced on planting | `agronomy.ts:622-669` | source-verified |
| Invariants | lot/quality range checks; pressure clamps 0..1 | `invariants-sensing-marketing-water.ts:152`, `pests.ts:60-83` | source-verified |
| Scoring | `scoreFarmRun` (not traced per-asset here) | `scoring.ts` | source-verified |
| Second cycle / 365-day terminal | not run | — | not re-probed |
| Economics | 2,400¢/acre saved vs loss taken cannot be established from source | `pests.ts:417` | not verifiable |

Technical support is real for barley (grade + DON + rejection) and partial for winter wheat (grade only, no mycotoxin); economics unproven.
