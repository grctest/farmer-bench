# Stage 9 — Observation and alerts

**Verdict: Partially functional.** Scouting and the advisory field read disclose
pressure, threshold, stage and enabling tools; the actionable spray alert exists
but prices its threshold against a flat crop-value fallback (SA-01, High), and
the advisory/live pressure bases can disagree (SA-04, Low). Evidence class:
**source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — observation entries | Pass | `observe.ts#buildObservation:4412` publishes `pestIncidentAdvisory`; `observe-views.ts:5077–5078` publishes `pestObservationAlerts` + `pestForecastAlerts` | source-verified |
| Reachable — scouting tool | Pass | `field-work.ts#scout_field:696–...` phase `*`, `fieldId`/`zoneId`; `scout_field_visit` for paid visits (`info-economy.ts:628`) | source-verified |
| Executed — observation recorded | Pass | `scoutingEntry` with `treatment.treat/economicThreshold/currentPressure/profileId` persisted to `field.scoutingHistory` (`field-work.ts:916–955`) | source-verified |
| Effective — discloses pressure + threshold | Pass | `pestEpidemiologyAdvice:257–287` (`economicThreshold`, `actionThreshold`, `degreeDayShare`); advisory `pestPressure` block `observe-alerts.ts:3989–4003` | source-verified |
| Effective — threshold alert uses correct crop value | **Fail** | `pests.ts#pestObservationAlerts:780–789` with no catalog → `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE=100_000` (693); only caller `observe-views.ts:5077` passes no catalog | source-verified |
| Effective — next enabling tool | Pass | Alert `enablingTool:'spray_field'` (`pests.ts:796`) / `'scout_field'` (`observe-alerts.ts:2209`); advisory block `enablingTool:'scout_field'` (4002); `noticeEnablingTool` normalises hints (`tools.md:51`) | source-verified |
| Observable — stage window | Pass | `scout_field` returns `stage` (963); `pestEpidemiologyAdvice` uses `stageSusceptible` (173–175, 180); forecast skips out-of-stage profiles (`observe-alerts.ts:2176–2182`) | source-verified |
| No hidden outbreak | Pass | `pestScoutingAccumulatedPressure:249–275` derives alert pressure from persisted scouting history within a 7-day window; `pestIncidentAdvisory` observation-only | source-verified |
| Recoverable — stale/low reads | Pass | `sprayThresholdBlock` returns `ENABLING_TOOL_REQUIRED`/`BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'` (`field-work-resistance.ts:165–218`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `scout_field`, `scout_field_visit`,
  `get_field_status`, `get_crop_guide`, `get_observation` (`lat.md/tool-catalog.md:13–15`);
  all reads are phase `*`. No caller supplies observed pressure or threshold.
- **Registration and availability:** observation tools registered once;
  alerts assembled in `observe-views.ts#buildObservationSlices` (5050–5090).
- **Handler:** `field-work.ts#scout_field.invoke:705–...` computes components,
  profile, quality, epidemiology, noisy observed values and a bounded 12-entry
  scouting history; `pests.ts#pestObservationAlerts:756–799` scans all fields for
  above-threshold latest reads.
- **Engine mutation:** scouting history is the only mutation; alerts are derived
  views, no state write.
- **Scheduler/Night caller:** `observe` slot last in `tick.ts#runTick`; provider
  loop rebuilds the view each round (`lat.md/tools.md:33`).
- **Persisted state and invariants:** `field.scoutingHistory` capped at 12
  (`field-work.ts:951`); advisory projections carry `settlementInput:false`
  (`observe-alerts.ts:4001`; `tools.md:37`); enabling-tool references validated
  (`enabling-tool-integrity.ts`, `tools.md:49`).
- **Observation/alert:** `pest:threshold:<field>:<profile>` event alert,
  `pest:forecast:<field>:<profile>` next-day alert, `pestPressure` and same-mode
  resistance blocks; provisional profiles carry `PROVISIONAL_PEST_LABEL`
  (`observe-alerts.ts:2034–2049`).
- **Ledger/NAV settlement:** none — alerts only; the spray work order they point
  to posts the ledger (stage 5).
- **Exact source symbols:** `pests.ts#pestObservationAlerts:735`,
  `#pestScoutingAccumulatedPressure:249`, `#pestCropValueCentsPerAcre:701`,
  `#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE:693`; `observe-views.ts:5077`;
  `observe-alerts.ts#pestForecastAlerts:2134`, `#fieldDecisionProjection:3971`,
  `#pestProfileDisclosure:2040`; `field-work.ts#scout_field:696`;
  `dispatcher.ts:1538` (catalog available to tool handlers but not observation).

## Finding

**SA-01 (High).** Thread the crops catalog into `observe-views.ts` →
`pestObservationAlerts(state, catalog)` so the alert's `economicThreshold` uses
`pestCropValueCentsPerAcre(soybean) = 80,500¢/ac` (threshold `0.171`) rather than
the flat `100,000¢/ac` proxy (`0.1375`). This also removes the contradiction where
the alert says treat at `0.14–0.17` pressure but the scout booking gate refuses as
`BELOW_ACTION_THRESHOLD`. Not a re-opening of V-05/V-04 at the helper level.
