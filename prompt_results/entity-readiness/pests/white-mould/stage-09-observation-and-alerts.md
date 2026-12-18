# Stage 9 — Observation and alerts

**Verdict: Partially functional.** Scouting, `get_field_status` and the observation
tail disclose pressure, threshold, stage window and enabling tools. Two gaps remain:
the live threshold alert uses the flat 100,000¢/acre crop-value fallback because its
only production caller passes no catalog (WM-02), and soybean has no crop-bound
fungicide-window deadline alert (WM-03).

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `scout_field`, `get_field_status`, `get_observation`, `get_crop_guide` all provider-visible. |
| R | pass | Read tools available in all phases; alerts name registered enabling tools. |
| X | pass | `buildObservationTail` fans in pest alerts; scouting records persist. |
| F | partial | Disclosure is rich, but the alert's threshold can disagree with settlement (WM-02). |
| O | partial | Stage-window deadline missing for soybean (WM-03); other alerts recoverable. |
| S | pass | Alerts are derived views; no state/ledger writes. |
| P | not re-probed | No fixed-seed probe. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Threshold alert | `pests.ts#pestObservationAlerts` 735–800 | source-verified | Accepts `catalog?`; uses `pestCropValueCentsPerAcre(crop) ?? 100000`; emits `spray_field` alert. |
| Live call site | `observe-views.ts#buildObservationTail` 4896, 5077 | source-verified | Calls `pestObservationAlerts(state)` — **no catalog argument**. |
| Observation options | `observe.ts#ObservationOptions` 3449–3465 | source-verified | No catalog field; `seed` present but not crop value. |
| Advisory card | `field-work-advisory.ts#pestEpidemiologyAdvice` 116–288; caller `field-work.ts:824–840` | source-verified | Publishes profile/DD/wetness/threshold/stage/forecast with catalog value. |
| Forecast alert | `observe-alerts.ts#pestForecastAlerts` 2134–2218 | source-verified | Uses `pestDegreeDayPressure` + `actionThreshold`; names `scout_field`. |
| Provisional label | `observe-alerts.ts#pestProfileDisclosure` 2040–2049, `PROVISIONAL_PEST_LABEL` 2034 | source-verified | `white_mould` is non-provisional ⇒ no label. |
| Stage window | `pests.ts#CROP_SPRAY_WINDOWS` 1351–1383, `#cropSprayWindowAlert` 1395–1457 | source-verified | Only `dry_bean`, `barley`, `potato`; returns `null` for soybean. |
| Scouting | `field-work.ts#scout_field` 699+; `info-economy.ts#scout_field_visit` 628 | source-verified | Publishes `profileId`, `economicThreshold`, `currentPressure`. |

## Complete trace

- **Disclosed:** for a soybean field in `flowering`/`grain_fill`, `get_field_status`
  calls `pestEpidemiologyAdvice` (824–840) which publishes the white_mould profile,
  accumulated GDD, `degreeDayShare`, `leafWetnessHours`, `actionThreshold`,
  `economicThreshold`, `stageSusceptible`, `advisoryOnly:true`, `pressureSource`, and
  a next-day forecast (or `forecastUnavailableReason`). `pestForecastAlerts` raises a
  `pest:forecast:<field>:white_mould` alert naming `scout_field` when advisory pressure
  exceeds `actionThreshold=0.2`.
- **Threshold alert:** `pests.ts#pestObservationAlerts` (735–800) reuses
  `profileForCropState`, `pestCropValueCentsPerAcre` and `pestTreatmentDecision` and
  emits `pest:threshold:<field>:white_mould` with `enablingTool:'spray_field'` when the
  decision says treat. Its **only** production caller is `observe-views.ts:5077` with
  no catalog, so `cropValueCentsPerAcre` is always the flat
  `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (693) instead of the catalog-derived
  value that settlement uses at `crop-completion-harvest.ts:1396`. With soybean value
  ~58,500¢/acre, the published threshold ≈0.231 vs settlement-consistent ≈0.396 —
  the alert can fire when treatment does not pay at the real crop value. **WM-02.**
- **Stage deadline:** `cropSprayWindowAlert` is fanned into `observe-alerts.ts:1444`,
  but `cropSprayWindowFor('soybean')` is `undefined` (the rule table has only
  dry_bean/barley/potato), so no `spray_field` deadline alert exists for white mould.
  The flowering/grain_fill window is still discoverable via `get_crop_guide`/field
  status. **WM-03.**
- **Recovery:** enabling-tool hints are normalized by `noticeEnablingTool` /
  `enabling-tool-aliases.ts`; `scout_field`, `spray_field`, `activate_work_order` are
  registered. Provisional disclosure applies only to provisional profiles.

## Findings

- **WM-02 (High):** live alert threshold uses flat fallback crop value (call-site gap).
- **WM-03 (Medium):** no crop-bound white-mould fungicide-window deadline alert.
- **WM-04 (Low):** advisory forecast/degree-day numbers must stay labelled advisory.

All fixes and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

V-04 helper resolution is acknowledged (README), but the live fan-in still omits the
catalog; WM-02 is reported strictly as that residual call-site gap.

**Evidence class:** **source-verified**; threshold arithmetic source-derived, not runtime-probed.
