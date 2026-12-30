# Stage 9 — Observation and alerts

**Status: Partially functional (source-verified).** Pressure, threshold, profile and enabling tool
are disclosed. The stage window (F-04) and numeric threshold payload (F-07) are missing, and the
forecast alert is dead (F-06).

## Evidence matrix

| Surface | Disclosure | Class |
|---|---|---|
| `scout_field` result | `weeds`/`insects`/`disease`, `pestQuality`, `expectedLossPct`, `epidemiology` (`advisoryOnly: true`), `treatment.{treat, economicThreshold, currentPressure, profileId}`, `advice`, `beneficialReleases`, `resistance` | source-verified |
| `get_observation` / `fieldDecisionProjection` | `pestPressure` block: `profileId`, `pressure`, `actionThreshold`, `economicThreshold`, `preventableLossCentsPerAcre`, `treatmentCostCentsPerAcre`, `cropValueCentsPerAcre` + `cropValueBasis`, `degreeDayShare`, `scoutingAgeDays`, `enablingTool: 'scout_field'`, `basis: 'advisory-projection'`, `settlementInput: false` | source-verified |
| Threshold alert | `pestObservationAlerts` (`pests.ts:749`) published at `observe-views.ts:7640`: `id='pest:threshold:<field>:<profile>'`, message with pressure %, `enablingTool: 'spray_field'`, severity medium/high | source-verified |
| Stage window | not disclosed; only implicit `economicThreshold=1` when off-stage | **gap** (F-04) |
| Threshold value in alert payload | not included in `pestObservationAlerts`; present only in the field projection | **gap** (F-07) |
| Forecast alert | `pestForecastAlerts` (`observe-alerts.ts:2448`) — uses one-day GDD vs 420-DD threshold, cannot reach 0.18 | **dead** (F-06) |
| Warning on stale scouting | `SPRAY_SCOUT_FRESHNESS_DAYS = 45` gate in `sprayThresholdBlock` | source-verified |

## Trace

- **Tool/action:** `scout_field` (field_work, `*`), `get_observation` (observe, `*`).
- **Handler:** `field-work.ts:708-1068`; `observe-views.ts` alert fan-in.
- **Engine mutation:** scouting appends to `field.scoutingHistory` (12-entry cap, same-day unique
  ids).
- **Night/scheduler:** none for the alert reads (they are computed on observation).
- **Persisted state:** `field.scoutingHistory` entries with `pressure`, `uncertainty`, `focus`,
  `treatment`.
- **Ledger/NAV:** scouting is free (no charge); `scout_field_visit` charges separately.
- **Invariants:** scouting history capped; `pestScoutingAccumulatedPressure` clamps.

## Assessment

The observation surface is rich and actionable: it names the profile, pressure, economic
threshold, the value basis, the age of the scout, and the enabling tool. The main friction is
F-04 (no stage window) and F-07 (alert lacks the threshold number in its own payload).
