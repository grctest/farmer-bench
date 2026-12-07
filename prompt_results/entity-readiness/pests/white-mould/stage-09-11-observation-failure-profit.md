# White mould — stages 9–11: observation/recovery, failure modes, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 9 — Observation and alerts

**Verdict: partially functional.** An infection alert fires, but the crop-bound fungicide-window alert is unreachable for soybean and the pest alert uses a fallback crop value.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Scouting observation recorded | `scout_field` writes `scoutingHistory` entry with `pressure`, `uncertainty`, `treatment` | `field-work.ts:898-913` | source-verified |
| `buildObservation` publishes pest incident view | `pestIncidentAdvisory` from scouting history | `observe.ts` / `pests.ts:217`, documented `precision-agronomy.md:53` | source-verified |
| Infection-pressure alert | `stand.infectionPressure ≥ 0.5` → alert with `enablingTool: get_spray_stop_status` | `observe-alerts.ts:1246-1254` | source-verified |
| Threshold pest alert | `pestObservationAlerts` pushes `spray_field` alert when `pestTreatmentDecision.treat` | `pests.ts:684-696`, published `observe-views.ts:3428` | source-verified |
| Crop-bound window alert for white mould | **unreachable**: `CROP_SPRAY_WINDOWS` has only `dry_bean`,`barley`,`potato`; `cropSprayWindowFor('soybean')` → undefined → `cropSprayWindowAlert` returns null | `pests.ts:1250-1291`, `observe-alerts.ts:1292-1299` | source-verified (finding WM-1) |
| Alert crop value | live call site passes **no catalog** → `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` always used | `observe-views.ts:3428`, `pests.ts:593`, `pests.ts:682-683` | source-verified (finding WM-7) |
| Forecast alert | `pestForecastAlerts` via `pestDegreeDayPressure`, enabling `scout_field` | `observe-alerts.ts:1930-1954`, `observe-views.ts` tail | source-verified |
| Next enabling tool disclosed | alerts name `spray_field` / `scout_field` / `get_spray_stop_status` | as above | source-verified |

The agent is told about infection pressure and a generic pest threshold, but never receives a white-mould *window deadline* ("book before day X") the way dry-bean/barley/potato do. This is agent friction and a mismatch with the comment at `observe-alerts.ts:1279` that claims "head/blight/white-mould window is visible".

## Stage 10 — Failure modes and recovery

**Verdict: mostly functional (source-verified).** Each rejection is specific and non-destructive.

| Scenario | Behaviour | Source | Class |
|---|---|---|---|
| Out-of-stage pest | `profileForCropState` stage gate excludes profile → `infectionPressure = 0`, no loss | `pests.ts:547-553`, `crop-zones.ts:1637-1638` | source-verified |
| Insufficient cash (treatment) | spray books against inventory; `release_beneficials` refuses `INSUFFICIENT_FUNDS`; work-order cash check at activation/execution | `beneficials.ts:177` | source-verified (spray cash gate at creation not confirmed) |
| Blocked label/PHI/REI/buffer | `LABEL_VIOLATION` (blocks list) | `registry-work-orders.ts:2065-2084` | source-verified |
| Weather-washed / drifted spray | drift gate `PRECONDITION_FAILED`; drifted spray caps quality (`driftBlown`), rainfast handled in label checks | `field-work.ts:374-398`, `agronomy.ts:1046-1048` | source-verified |
| Untreated outbreak | `pest_outbreak` event lowers quality ceiling (`pestOutbreakActive`) | `agronomy.ts:1039-1047` | source-verified |
| Caller-forged efficacy | settlement ignores caller efficacy, uses `profile.treatmentEfficacy` | `pests.ts:739` | source-verified |
| Duplicate treatment | `DUPLICATE_SPRAY` within 7-day window | `field-work.ts:422-442`, `application-constraints.ts:1144-1146` | source-verified |
| No fresh scouting | `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`) | `field-work-resistance.ts:165-177` | source-verified |

No rejection path mints a lot or cash; refusals return the unchanged state.

## Stage 11 — Profit, invariants and repeatability

**Verdict: not verifiable economically; invariants/persistence structurally present.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Pressure persists across tick/phase | telemetry written each tick; `settledPestProfileId` stamped at Night | `agronomy.ts:1973-2071` | source-verified |
| Survives year boundary | resistance rebuilds from prior-year sprays; stand replaced on new planting | `agronomy.ts:622-669` | source-verified |
| Invariants | `assertStateInvariants` validates lot/quality ranges incl. `blightPressure` unit interval; pest pressure clamps 0..1 | `invariants-sensing-marketing-water.ts:152`, `pests.ts:60-83` | source-verified |
| Scoring includes assets/liabilities | `scoreFarmRun` (not entity-specific) | `scoring.ts` | source-verified (not traced per-asset here) |
| Second cycle / 365-day terminal state | structure supports replanting; **not run** | — | not re-probed |
| Economics (2,800¢/acre saved vs loss taken) | cannot be established without a fixed-seed run; profile cost is advisory | `pests.ts:402` | not verifiable |

Technical support is real (pressure→quality→lot, resistance, beneficials, wildlife); economic viability is unproven and must not be inferred from the profile numbers.
