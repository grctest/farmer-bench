# Stage 9 — Observation and alerts

**Verdict: partially functional.** Evidence: **source-verified**.
Findings: FH-02 (High), FH-03 (Medium), FH-04 (Low).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `scout_field`, `get_field_status`, `get_observation`, `get_profit_levers` registered phase `*` | source-verified |
| R | Read tools need no prerequisite; `scout_field` needs a stand | source-verified |
| X | `buildObservation` → `buildObservationTail` → alerts | source-verified |
| F | Alerts disclose pressure, threshold (scout), window deadline (barley), enabling tool | source-verified |
| O | `pestObservationAlerts`, `cropSprayWindowAlert`, `crop:infection`, advisory basis labels | source-verified |
| S | Scouting history bounded to 12; alerts derived from persisted state | source-verified |

## Complete trace

- **Public tool/action and schema:** `scout_field` (`field-work.ts:699`),
  `get_field_status` (`observability.ts`), `get_observation` (`observe.ts:0`);
  read-only schemas keep identity/filter/paging keys and `action` where listed.
- **Registration/availability:** `observeToolEntries`/`observabilityToolEntries`
  are phase `*`; `providerVisibleTools` admits them; enabling-tool hints are
  normalized by `enabling-tool-aliases.ts`/`noticeEnablingTool`.
- **Handler:** `scout_field` (`field-work.ts:705-1027`) publishes
  `disease`, `pestQuality`, `expectedLossPct`, `epidemiology` (with
  `economicThreshold`, `currentPressure`, `treatment.treat`) and `advice`
  naming threshold/retreat behavior; `pestProfileDisclosure` labels provisional
  profiles. `pestEpidemiologyAdvice` supplies `forecastUnavailableReason` when
  the horizon crosses year end (`field-work-advisory.ts:191-197`).
- **Engine mutation:** scouting writes a bounded `scoutingHistory` row with
  `pressure`, `focus:'pest'`, and `treatment` (`:916-955`).
- **Scheduler/Night caller:** `buildObservation` rebuilds the view per round;
  `buildObservationTail` (`observe-views.ts:4896+`) fans in alerts at `:5077`.
- **Persisted state/invariants:** 12-visit scouting history cap; alert ids are
  keyed by field/profile so they dedupe (`pest:threshold:<field>:<profile>`).
- **Observation/alert:** `pestObservationAlerts` (`pests.ts:735-800`) raises an
  above-threshold `spray_field` alert; `cropSprayWindowAlert`
  (`pests.ts:1395-1457`) raises a barley fungicide-window alert with
  `deadlineDay`, `windowStartDay`, `actionPressure`, `treatmentCostCentsPerAcre`,
  `advisory:false`; `crop:infection` at ≥0.5 pressure points to
  `get_spray_stop_status`.
- **Ledger/NAV settlement:** none; all alerts are observation-only, and
  advisory numbers carry `settlementInput:false` / `ADVISORY_PROJECTION_BASIS`.

## Gaps

- **FH-02 (High):** `observe-views.ts:5077` calls `pestObservationAlerts(state)`
  with **no catalog**, so the handler's `pestCropValueCentsPerAcre(crop) ??
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` (`:783-784`) falls back to the flat
  100,000¢/acre proxy. `ObservationOptions` (`observe.ts:3449-3465`) has no
  catalog field to thread. Meanwhile `scout_field`'s `pestEpidemiologyAdvice`
  *does* pass the catalog (`field-work.ts:837-839`), so the observation alert
  and the scouting advice publish different economic thresholds for the same
  FHB field. Fix in `findings-and-fixes.md#FH-02`.
- **FH-03 (Medium):** `CROP_SPRAY_WINDOWS` (`pests.ts:1351-1383`) defines rules
  for `dry_bean`, `barley`, `potato` but **not `winter_wheat`**, despite the FHB
  profile listing both as hosts and `fungicideSprayedAtHead`/`fusariumTimingAdjustment`
  covering both. Winter-wheat flowering therefore gets no deadline-bearing
  spray-window alert, only the generic `crop:infection` alert.
- **FH-04 (Low):** the advisory FHB degree-day band
  (`observe-views.ts:3289-3310`) calls `pestDegreeDayPressure` without
  `leafWetnessHours`, so `diseaseInfectionPressure` returns 0 and the published
  band magnitude is always 0% even after the 400-DD share accumulates. It is
  correctly marked `advisoryOnly:true`, so this is a misleading readout, not a
  settlement defect.
