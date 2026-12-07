# Potato late blight — stages 9–11: observation/recovery, failure modes, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 9 — Observation and alerts

**Verdict: fully functional for the window alert; one value-source gap.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Scouting observation | `scout_field` records history + observed blight pressure | `field-work.ts:874-913` | source-verified |
| Infection alert | `stand.infectionPressure ≥ 0.5` alert | `observe-alerts.ts:1246-1254` | source-verified |
| Potato fungicide window | `CROP_SPRAY_WINDOWS.potato` (−10/+14, 0.3) → `cropSprayWindowAlert`; pressure `blightPressure ?? infectionPressure` | `pests.ts:1274-1281`, `observe-alerts.ts:1287-1299` | source-verified |
| Window matches protectant window | both −10/+14 and 0.3 | `crop-completion.ts:1346-1347` vs `pests.ts:1271-1280` | source-verified |
| Threshold pest alert | `pestObservationAlerts` → `spray_field` | `pests.ts:684-696`, `observe-views.ts:3428` | source-verified |
| Alert crop value | no catalog at live call → constant fallback | `observe-views.ts:3428`, `pests.ts:593` | source-verified (PB-4) |
| Resistance alert | ≥0.5 → `scout_field` alert | `observe-alerts.ts:2148-2162` | source-verified |

The agent receives a deadline-based potato blight window alert consistent with the harvest protectant window, plus infection and resistance alerts.

## Stage 10 — Failure modes and recovery

**Verdict: mostly functional (source-verified).**

| Scenario | Behaviour | Source | Class |
|---|---|---|---|
| Out-of-stage | `profileForCropState` stage gate | `pests.ts:547-553` | source-verified |
| Insufficient cash | beneficial release checks funds; spray books against inventory | `beneficials.ts:177` | source-verified |
| Label/PHI window blocked | `LABEL_VIOLATION` | `registry-work-orders.ts:2065-2084` | source-verified |
| Weather-washed spray | drift `PRECONDITION_FAILED`; drifted spray caps quality | `field-work.ts:374-398`, `agronomy.ts:1046-1048` | source-verified |
| Untreated outbreak | `pest_outbreak` lowers ceiling | `agronomy.ts:1039-1047` | source-verified |
| Caller-forged efficacy | ignored at settlement | `pests.ts:739` | source-verified |
| Duplicate treatment | `DUPLICATE_SPRAY` | `field-work.ts:422-442` | source-verified |

## Stage 11 — Profit, invariants and repeatability

**Verdict: not verifiable economically; structural persistence present.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Pressure persists | `cropQuality.blightPressure` written at Night; telemetry per tick | `agronomy.ts:1485-1514`, `:1973-2071` | source-verified |
| Year boundary | resistance rebuilds from prior year; stand replaced | `agronomy.ts:622-669` | source-verified |
| Invariants | `blightPressure` unit-interval check; pressure clamps | `invariants-sensing-marketing-water.ts:152`, `pests.ts:60-83` | source-verified |
| Scoring | `scoreFarmRun` (not traced per-asset) | `scoring.ts` | source-verified |
| Second cycle / 365-day terminal | not run | — | not re-probed |
| Economics | 4,200¢/acre saved vs loss cannot be established from source | `pests.ts:432` | not verifiable |

Technical support is substantial (window alert, protectant timing, curing, grade); economics unproven.
