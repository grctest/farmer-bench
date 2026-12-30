# Stage 9 — Observation and alerts

## Scope

Verify scouting observations, `scout_field`, `buildObservation` and any threshold alert disclose the current pressure, the economic threshold, the stage window and the next enabling tool (a spray work order or a beneficial release); a hidden outbreak is agent friction.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| `scout_field` payload | returns observed `weeds`/`insects`/`disease`, `epidemiology` (profileId, accumulatedDegreeDays, degreeDayThreshold, degreeDayShare, leafWetnessHours, actionThreshold, economicThreshold, treatment), `advice`, active `beneficialReleases`, resistance | `field-work.ts:708-1060`; `field-work-advisory.ts:116-296` | source-verified |
| `buildObservation` | includes `pestIncidentAdvisory` (from scouting history) and `fieldDecisionProjection` (`pestPressure`, `protectantWindow`, resistance) | `observe.ts:1371-1390`, `6152` | source-verified |
| Alert fan-in | `buildObservation` merges `pestObservationAlerts(state, catalog)` and `pestForecastAlerts(state, seed)` | `observe-views.ts:7636-7642` | source-verified |
| Threshold alert | `pestObservationAlerts`: requires latest scouting entry and pressure > 0; selects profile from `{weeds: pressure, insects: pressure, disease: pressure}`; calls `pestTreatmentDecision`; emits `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'` | `pests.ts:749-828` | source-verified (F-02) |
| Persisted-pressure alert | `crop:infection:<field>` fires when `stand.infectionPressure >= 0.5`, message names leaf-wetness disease pressure and `enablingTool: 'get_spray_stop_status'` | `observe-alerts.ts:1659-1667` | source-verified |
| Forecast alert | `pestForecastAlerts` computes a one-day forecast degree-day pressure for the crop's rule-allowed profiles; white_mould is eligible on soybean at flowering/grain_fill | `observe-alerts.ts:2445-2525` | source-verified (dead at current scale — see F-12) |
| Window alert | `cropSprayWindowAlert` returns null for soybean because `CROP_SPRAY_WINDOWS` has no soybean row; `protectantWindow` is likewise absent | `pests.ts:1365-1410`; `observe-alerts.ts:4730-4770` | source-verified (F-03) |
| Disease read | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours`, and a coarse `treatmentBand` (`treat` ≥0.5, `watch` ≥0.25, else clear); `enablingTool: 'scout_field'` | `quotes.ts:911-946` | source-verified (F-07) |
| Stage window exposure | `pestEpidemiologyAdvice` does not echo `susceptibleStages` or `stageSusceptible`; `pestPressure` does not either | `field-work-advisory.ts:275-296`; `observe-views.ts:4640-4665` | source-verified (F-07) |
| Advisory yield limiter | `fieldYieldLimiters` iterates only `corn_rootworm` and `fusarium_head_blight`; white_mould's degree-day band is never published | `observe-views.ts:4605-4628` | source-verified (F-12) |
| Enabling-tool integrity | alert `enablingTool` references are validated against the provider-visible registry | `enabling-tool-integrity.ts#validateRegisteredToolReference`; `lat.md/enterprise-economics.md#Schema, observation and NAV` | source-verified |

## Trace

1. `buildObservation(state, ...)` (`observe.ts:5509`) builds per-field payloads, adding `pestIncidentAdvisory` and `fieldDecisionProjection`.
2. The alert list merges `pestObservationAlerts` and `pestForecastAlerts` (`observe-views.ts:7636-7642`), then maps each alert's `enablingTool`.
3. `pestObservationAlerts` reads the latest scouting entry, assigns the scalar pressure to all three guilds, runs `profileForCropState` (tie-break gives `soybean_aphid`), and emits the alert.
4. Separately the `crop:infection` alert fires from persisted `stand.infectionPressure` and points the agent at `get_spray_stop_status`.
5. `scout_field` returns the observed per-guild numbers and the `epidemiology` block for the *selected* (weed) profile.

## Verdict

**Partially functional (source-verified).** Pressure and thresholds are observable, but two defects make the white_mould warning path misleading: the threshold alert and `pestPressure` projection name `soybean_aphid` (F-02), and the white-mould spray window is never published (F-03). Additional gaps: no persisted-pressure economic-threshold alert (F-06), `get_disease_risk` lacks threshold/window/spray tool (F-07), no stage-window exposure (F-07), and the advisory degree-day band is missing for white_mould (F-12).

## Findings

- F-02 (High): threshold alert and `pestPressure` projection misname the pest as `soybean_aphid`.
- F-03 (Medium): no soybean spray window / `protectantWindow`.
- F-06 (Medium): no economic-threshold alert driven from persisted `infectionPressure`.
- F-07 (Low): `get_disease_risk` / epidemiology omit threshold, stage window, and direct spray tool.
- F-12 (Low): white_mould advisory degree-day band never published in `fieldYieldLimiters`.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `get_observation` (`observe`, `*`), `get_disease_risk`, `get_spray_stop_status`, `get_field_status`, `scout_field` | `observe.ts#observeToolEntries`; `quotes.ts:914`; `observability.ts:2976` | source-verified |
| Exact schema | fallback schemas for reads; read-only (`isReadTool`); `scout_field` accepts `fieldId`/`zoneId` | `input-schema-fallbacks.json`; `registry.ts:882-930` | source-verified |
| Registration / availability predicate | phase `*`; `availableToolsForState` admits all in any phase | `registry.ts:1092` | source-verified |
| Handler | `buildObservation` → `fieldDecisionProjection` → `pestObservationAlerts`, `pestForecastAlerts`; `getDiseaseRisk`; `sprayThresholdBlock`/epidemiology | `observe.ts:5509`, `6152`; `observe-views.ts:7636-7642`; `pests.ts:749` | source-verified |
| Engine mutation | none (read-only). Alerts/observations derive from persisted state | — | source-verified |
| Scheduler / Night caller | observation is built by the runner/observation path; alerts include night-updated state | `observe.ts:5509` | source-verified |
| Persisted state & invariants | `field.scoutingHistory`; `cropStand.infectionPressure`; `enablingTool` references validated against the registry | `field-state.ts`; `enabling-tool-integrity.ts` | source-verified |
| Observation / alert | `pest:threshold` (F-02 misnames), `crop:infection` (≥0.5), `pest:forecast`, `crop:spray_window` (absent for soybean, F-03) | `pests.ts:815`; `observe-alerts.ts:1659`, `2516` | source-verified |
| Ledger / NAV settlement | none (observation only) | — | source-verified |
| Exact source symbol | `pestObservationAlerts`, `pestIncidentAdvisory`, `cropSprayWindowAlert`, `pestForecastAlerts`, `buildObservation` | `pests.ts:749`, `217`, `1421`; `observe-alerts.ts:2445`; `observe.ts:5509` | source-verified |
| Evidence class | source-verified | — | — |
