# Stage 9 — Observation and alerts

**Verdict: Partially functional.** Scouting, `buildObservation` and the advisory
`pestPressure` seam do disclose pressure, threshold, degree-day share and, for
PVY at emergence, the provisional label with `settlementInput: false`. But the
two *actionable* alerts resolve to late blight: `pestObservationAlerts` skips
provisional profiles, and `CROP_SPRAY_WINDOWS.potato` names only late blight, so
no stage window, deadline or enabling tool is disclosed for PVY/blackleg and
blackleg never appears anywhere. Hidden-outbreak friction remains. (PP-05 Medium,
PP-08 Low.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `scout_field`, `scout_field_visit`, `get_field_status`, `buildObservation`, `pestObservationAlerts`, `cropSprayWindowAlert` available. |
| R | pass | Scouting available in M/A/E phases; needs planted stand. |
| X | pass | `scout_field` writes bounded scouting history and returns epidemiology report. |
| F | partial | Advisory figures honest; action alerts name late blight, not these profiles. |
| O | partial | PVY disclosed at emergence with label; blackleg undisclosed; no stage window for either. |
| S | pass | Scouting history persists (12-visit cap); no cash minted on observation. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Scout tool | `field-work.ts#scout_field` 699+; treatment block 932–940 | source-verified | Publishes `treat`, `economicThreshold`, `currentPressure`, `profileId` (PVY at emergence), but no provisional flag in this block. |
| Advisory report | `field-work-advisory.ts#pestEpidemiologyAdvice` 116–288 | source-verified | `advisoryOnly: true` (267); `forecastUnavailableReason` (276–285); threshold and pressure. |
| Observation seam | `observe-alerts.ts:3971-4005` | source-verified | `profileForCropState(...,{includeProvisional:true})`, `...pestProfileDisclosure(profile)`, `basis:'advisory-projection'`, `settlementInput:false`, `enablingTool:'scout_field'`. |
| Threshold alert | `pests.ts#pestObservationAlerts` 735–800; published `observe-views.ts:5077` | source-verified | `profileForCropState` **without** includeProvisional → late blight for potato; alert names `profile.name`, enables `spray_field`. |
| Spray window alert | `pests.ts#CROP_SPRAY_WINDOWS` 1351–1383, `#cropSprayWindowAlert` 1395–1457; caller `observe-alerts.ts:1444` | source-verified | Only potato rule is `potato_late_blight`, action 0.3, 4,200¢/acre, `advisory:false` in its data block. |
| Build observation | `observe.ts#buildObservation` 4412 (`pestIncidentAdvisory`) | source-verified | Observation-only accumulator seam; no canonical state member. |
| Recovery tool hints | `field-work-resistance.ts` enablingTool `scout_field`; `beneficials` release refused on potato | source-verified | Next enabling tool for a disease outbreak is `spray_field`; beneficial release is not actually available (PP-04). |

## Complete trace

- **Scouting:** `scout_field` builds `pestPressureComponents` (748–754), scopes
  by zone, resolves a profile with `pestProfileForCrop(..., {stage})` (763–765),
  and publishes an advisory `pestEpidemiologyAdvice` (824–840). The persisted
  scouting `treatment` stores `profileId: epidemiology.profileId` (939), which
  is `potato_pvy` only at emergence; blackleg never appears.
- **Observation:** `buildObservation` includes a `pestPressure` advisory block
  (`observe-alerts.ts:3979-4004`) resolved with `includeProvisional: true`,
  carrying `pestProfileDisclosure`, `degreeDayShare`, `actionThreshold`, a
  projection basis and `settlementInput: false`. This is honest labelling: the
  provisional PVY value is explicitly not a settlement input.
- **Threshold alert:** `pestObservationAlerts` (`pests.ts:735-800`) uses
  `pestTreatmentDecision` to decide whether to alert, but its
  `profileForCropState` call omits `includeProvisional`, so the alert always
  names "Potato late blight" and enables `spray_field` with blight economics.
  An agent chasing PVY pressure will be told to treat blight.
- **Stage window:** `cropSprayWindowAlert` returns a deadline and enabling tool
  only from `CROP_SPRAY_WINDOWS`, whose sole potato entry is late blight
  (10 days before / 14 days after flowering, action 0.3). There is no window,
  deadline or cost disclosure for PVY or blackleg.
- **Hidden outbreak:** no PVY/blackleg-specific alert means a severe outbreak of
  either can remain invisible as an actionable opportunity beyond the advisory
  observation seam — material agent friction (PP-05).

## Findings

- PP-05 (Medium) — alerts/windows name late blight only.
- PP-08 (Low) — scouting treatment lacks the provisional disclosure flag.

See [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes). Runtime
behaviour was not re-probed; no dispatcher probe.
