# Stage 9 — Observation and alerts

**Result: fully functional (with caveat).** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `pests.ts#pestObservationAlerts` (735-800), `#pestIncidentAdvisory` (217-247), `#pestPressureIncidentView` (195-215); `observe-alerts.ts#pestForecastAlerts` (~2140-2209); `scout_field`, `get_field_status`, `get_observation`. | source-verified | yes |
| Reachable | Persisted `field.scoutingHistory` plus a corn stand and catalog crop are the only inputs; no enabling tool needed to read. | source-verified | yes |
| Executed | `observe-views.ts:5077` appends `pestObservationAlerts(state)` to the alert list; `pestForecastAlerts(state, options.seed)` at `:5078`; `pestIncidentAdvisory` is published per field via `observe.ts#buildObservation` (docs: `precision-agronomy#Pest pressure`). | source-verified | yes |
| Effective | Alert names the field, pressure %, economic threshold decision, and registered enabling tool `spray_field` (`pests.ts:791-797`); forecast alert names `scout_field` (`observe-alerts.ts:2208-2209`). | source-verified | yes |
| Observable/recoverable | `pestProfileDisclosure` labels provisional profiles (`PROVISIONAL_PEST_LABEL`); `pestCropValueCentsPerAcre` is the intended crop-value authority; advisory slices carry `settlementInput:false`. | source-verified | yes (with GLS-01 caveat) |
| Settled/durable | Observation-only seam: `pestPressureIncidentView` is never a `FarmState` member; alerts derive from persisted history each rebuild. | source-verified | yes |
| Repeatable/economical | Alert id `pest:threshold:<field>:<profile>` and forecast id are stable; history sorted by absolute day. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** `get_observation` (alerts), `get_field_status`
  (leaf wetness, infection pressure, rotation pathogen pressure), `scout_field`
  (paid, publishes `profileId`, `economicThreshold`, `leafWetnessHours`,
  `degreeDayShare`, `pressureSource`, `actionThreshold`). Read-only, phase `'*'`.
- **Registration / availability predicate:** `observeToolEntries` /
  `observabilityToolEntries` / `fieldWorkToolEntries`; all provider-visible,
  single registrations.
- **Handler / engine mutation:** observation handlers mutate nothing. The
  underlying scouting visit does charge and append history
  (`info-economy.ts:759-777`).
- **Scheduler / Night caller:** alerts are rebuilt per round from persisted
  state by `buildObservation` (`observe.ts`) / `observationAlerts`
  (`observe-views.ts:5050-5090`).
- **Persisted state / invariants:** `field.scoutingHistory`,
  `stand.infectionPressure`, `stand.leafWetnessHours`,
  `field.cropQuality.settledPestProfileId`; enabling-tool hints validated by
  `enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Observation / alert:** `pestObservationAlerts` computes accumulated
  scouting pressure within `PEST_SCOUTING_WINDOW_DAYS=7` (`pests.ts:249-275,766`),
  selects the profile through `profileForCropState`, runs
  `pestTreatmentDecision` with the state-derived crop value when the catalog is
  supplied, and only alerts when `decision.treat` is true. The next-day forecast
  alert uses `pestDegreeDayPressure` with wetness and is advisory.
- **Ledger / NAV settlement:** none; alerts are advisory and name real tools.
- **Exact source symbols:** `src/farmbench/engine/pests.ts#pestObservationAlerts`,
  `#pestCropValueCentsPerAcre`, `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`,
  `#pestProfileDisclosure`, `src/farmbench/engine/observe-views.ts:5077-5078`.
- **Evidence class:** source-verified.

## Caveat (GLS-01, Medium)

`observe-views.ts:5077` calls `pestObservationAlerts(state)` **without** the
catalog argument. Inside the helper (`pests.ts:780-784`) `catalog?.crops.crops.find(...)`
therefore yields `undefined` and crop value falls back to the flat
`PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`:693`) instead of
`pestCropValueCentsPerAcre(crop)`. Scouting advice and harvest settlement do
pass the catalog (`field-work-advisory.ts:141-144`,
`crop-completion-harvest.ts:1395-1397`), so the authority exists but is bypassed
in the live alert path. Exact fix and regressions in
[findings-and-fixes.md](findings-and-fixes.md).

The 480-DD band is advertised as advisory only via `scout_field`
(`field-work-advisory.ts:267`); `observe-views.ts#harvestExplainView` publishes
degree-day bands only for `corn_rootworm`/`fusarium_head_blight` (`:3289`), not
GLS — see GLS-02.
