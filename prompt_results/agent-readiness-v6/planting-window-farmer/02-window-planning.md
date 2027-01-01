# 2. Window planning

**Scope:** compare per-crop planting slopes, calibrated soil-temperature gates, frost-tender
overrides, final-planting dates and remaining GDD. Verify March-based run days are converted
correctly to Jan-based insurance dates and that warnings, hard gates and override consequences are
distinct.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Per-crop slopes | `timing-curves.ts#PLANTING_SLOPES`, `timingSlopeForCrop` | source-verified | Pass (corn 121/0.004/0.009/10 °C, soybean 148/0.003/0.007/10 °C, potato 105/7.2 °C gate, etc.) |
| Calibrated windows/tiers | `CALIBRATED_PLANTING_WINDOWS`, `calibratedPlantingCropForCrop` | source-verified | Pass (corn 110–125, soybean 140–156, potato 95–115, spring grain 91–115, etc.) |
| Calibrated soil-temp gate | `calibratedPlantingSoilTempGate` | source-verified | Pass — used at `crop-zones.ts:381`; warns and only blocks at `COLD_SEEDBED_ZERO_YIELD` |
| Calibrated yield curve | `calibratedPlantingYieldFactor` | source-verified | Pass — live at `crop-completion.ts:853` |
| Frost-tender gate + override | `water-rights.ts#frostPlantingGate`, `FROST_TENDER_CROPS`, `FROST_CROP_HARDINESS_C` | source-verified | Pass — hard refusal `FROST_RISK` unless `frostOverride`; override persists `seedFrostGated` + `failedStandRisk` |
| Final planting dates | `FINAL_PLANTING_DAYS`, `finalPlantingDayForCrop`, `isPastFinalPlanting` | source-verified | Pass — RMA profile days merged over non-RMA table (one canonical deadline per crop) |
| Coverage void consequence | `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR` | source-verified | Pass — `void_uninsured` → 0.7× planting fitness at settlement; post-deadline planting is allowed, not blocked |
| Run-day ↔ Jan-DOY conversion | `core/calendar.ts#runDayFromJanDayOfYear`, `janDayOfYearFromRunDay`, `rmaDeadlineRunDay` | source-verified | Pass — run day 1 = Mar 1 = Jan DOY 60; RMA sales close 74 → run day 15; acreage 196 → run day 137 |
| Warning vs hard gate vs override distinct | `outsideCatalogWindowWarning`, `cold_seedbed` warning, `FROST_RISK` / `COLD_SEEDBED_ZERO_YIELD` codes, `frostOverride` | source-verified | Pass |
| Warnings surfaced in create result | `warnings` array from `createPlantingWorkOrder` including `outside_catalog_window` + calibrated tier note | source-verified | Pass |
| Deadlines observable | `plantingWindowDeadlines` → `get_upcoming_obligations.planningDeadlines` (`enablingTool: plant_field`, `lateTiers`, `replantTool: get_replant_advice`) | source-verified | Pass |

## Complete trace

- **Registration/schema:** `get_crop_guide` and `get_upcoming_obligations` are read tools; the
  `plant_field` mutation schema is `schemaWithExtraArgs('plant_field','field_work', ZONE_SCOPE_PROPERTIES)`
  (closed, `additionalProperties:false`), and `activate_work_order` has a closed hand-written schema.
- **Availability:** all phase-gated only; `plant_field` `'*'`, `activate_work_order` `'M/A/E'`,
  `get_crop_guide` `'*'`, `get_upcoming_obligations` `'*'`.
- **Handlers → engine:**
  - `createPlantingWorkOrder` computes `plantingJanDay = janDayOfYearFromRunDay(completedClock.day)`
    only at completion (`crop-completion.ts`); during creation it derives `seedbed`
    (`plantingSeedbedAssessment`), `frostGate`, and warnings.
  - `plantingWindowsForCrop` puts catalog optimal window over the calibrated optimum when the catalog
    crop is supplied and keeps the calibrated `lateTiers` + `minSoilTempC` + `finalPlantingRunDay` (converted once).
  - `plantingWindowDeadlines` scans unplanted, order-free fields and builds `planting_window`
    `DeadlineObservation`s with `dueDay = finalPlantingRunDay`.
  - `get_field_status`'s frost-escape projection converts the fixed `DEFAULT_FROST_DAY` through
    `runDayFromJanDayOfYear`.
- **Scheduler/Night:** none for planning; the planting order flows into scheduler dispatch
  (`activate_work_order`/`runScheduler`).
- **Persisted state:** `WorkOrderEffectData.kind='plant_crop'` carries `seedQuality`,
  `populationFactor`, `seedSettlementRequired`, `seedFrostGated`, `failedStandRisk`,
  `frostStandFailed`; `finalPlantingOverride` is rejected at booking (V28-01).
- **Observation/alerts:** `get_field_status` frost risk; `get_crop_guide` windows;
  `get_upcoming_obligations.planningDeadlines`; crust/replant alerts use the converted deadline.
- **Ledger/NAV:** no posting at planning; the dated penalty commits only at completion via
  `plantingFitness` and the 0.7 void factor.
- **Invariants:** `invariants-foundation.ts:825` still validates an optional `finalPlantingOverride`
  boolean on effect data (dead from public tools; see L-02).

## Source-derived arithmetic

- `runDayFromJanDayOfYear(74) = 15` (Mar 15). `RMA_INSURANCE_DEADLINES.salesClosingDay = 15`.
- `runDayFromJanDayOfYear(196) = 137`, matching `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` and
  `COMPLIANCE_FILING_REQUIREMENTS.acreage_report.dueDay = 137`.
- Corn `FINAL_PLANTING_DAYS = 151` (May 31) → run day 92; `calibratedPlantingYieldFactor('corn', 151)`
  penalises 131–140 at 0.005/day and 141+ at 0.015/day, so a day-151 plant would already be at the
  `FINAL_PLANTING_VOID_FACTOR` 0.7 ceiling with a zero-yield floor at the tier maths.

## Stage verdict

**Functional in source.** Slopes, gates, frost overrides, final-planting dates and Jan/run conversions
are consistent.

## Findings touching this stage

- L-02 (Low): residual `finalPlantingOverride` parameter/type/invariant cell (public tools reject it).

## Implementation note (2026-12-31)

L-02 is fixed: `finalPlantingCoverage` no longer accepts an override parameter, `WorkOrderEffectData` no longer declares `finalPlantingOverride`, and `assertStateInvariants` rejects that key on persisted plant effect data. See `findings-and-fixes.md#implementation-status-2026-12-31`.
