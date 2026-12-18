# Stage 3 — Ground truth

**Verdict: Partially functional.**

Scouting, paid scouting visits, soil sampling with seeded turnaround, precision-grid zone/prescription creation, variable-rate persistence and the Night nitrate-credit settlement all exist and are wired. Two honesty defects keep the stage from passing: pending precision-grid prescriptions are readable through `get_fields` before the lab result is available, and the free scouting walk persists exact un-noised pressure into history.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Free scouting walk | `scout_field` | `field-work.ts` `scout_field` | source-verified | Pass (no cash charge) |
| Paid visit | `scout_field_visit` | `info-economy.ts` handler → `scouting.ts#createScoutingRecord`, `scoutingCostCents`, `scoutingOwnerHours` | source-verified | Pass (cash + owner hours, 1,500¢ + 25¢/acre) |
| Sensor/subscription noise applies to visits | `scout_field_visit` | `sensorNoiseMultiplier` × `scoutingSubscriptionMultiplier`, floor 0.15 | source-verified | Pass, with kind-list drift (PAF-08) |
| Soil test prices composites | `soil_test` | `createSoilTestRecord` → `soilTestCompositeCount` × 1,500¢; standard ceil(acres/20), grid ceil(acres/2.5) | source-verified | Pass |
| Seeded turnaround and business days | `soil_test` | `soilTestTurnaroundDays` (25/60/15 split) + `addSoilTestBusinessDays` (skips weekends) | source-verified | Pass |
| Caller samplingConditions ignored | `soil_test` | handler validates then discards, derives from `field-work-advisory.ts#soilTestSamplingConditions`, echoes `ignoredArgs: ['samplingConditions']` | source-verified | Pass |
| Bad sampling conditions fail closed | `soil_test` | `assessSoilTestSamplingConditions` voids analytes (fertilizer/manure <28 d → all; WFPS >0.9 or >50 mm rain → nitrate), uncertainty ×2 | source-verified | Pass |
| Nitrate credit settles once at Night | Night pass | `settleSoilTestNitrateCredits` (called from `strip-trials.ts#settleStripTrialsNight` in the finance Night chain) stamps `nitrateCreditSettlement` | source-verified | Pass |
| Precision grid builds management zones | `soil_test` | `field-work-advisory.ts#precisionGridPrescription` → `persistVariableRateToField` → `buildManagementZones` + `variableRatePrescription` | source-verified | Pass |
| Pending prescriptions are withheld from status | `get_field_status`, `get_zone_detail` | `prescriptionsPending` check via `soilTestResultAvailable` | source-verified | Pass |
| Pending prescriptions are withheld everywhere | `get_fields` | `observe.ts#get_fields` strips `soilTests`, `cropStand`, `soil` only; `prescriptions`/`managementZones` are returned | source-verified | **Fail** (PAF-03) |
| VRA persists audited plans | `variable_rate_apply` | `observability-variable-rate.ts#variableRateApply` writes `field.prescriptions` + `zoneApplicationLogs` with `RX-VRA-*`/`VRA-*` ids | source-verified | Pass |
| VRA lime is a priced order path | `variable_rate_apply` | exact `lime` entries → `createLimeVraWorkOrders` from state-derived zone pH; `lime:*` redirected to `apply_lime` | source-verified | Pass |
| VRA does not match unpublished rates | `variable_rate_apply` | `hasPendingGridTest` suppresses planned-prescription matching | source-verified | Pass |
| Fertiliser order consumes planned prescriptions | `fertilise_field` | `registry-work-orders.ts#createFertilizerWorkOrder` → `prescriptionRatePerAcre`; suppressed while a grid test is pending; caller rate still allowed and capped by `fertilizerMaxRateLbPerAcre` | source-verified | Pass |
| Caller rates bounded by label ceiling | `fertilise_field` | `RATE_ABOVE_MAX` above the per-product/crop maximum | source-verified | Pass |
| Scouting history does not leak hidden truth | `scout_field` → `get_scouting_history` | persisted `pressure` uses un-noised `scopedComponents`; `uncertainty` is a fixed 0.08 | source-verified | **Fail** (PAF-06) |
| IDW surface is available | `get_soil_report` | `observe.ts` calls `interpolateSoilTestIdw` with grid composites | source-verified | Pass |
| Helpers are not presented as public tools | registry | `buildManagementZones`/`variableRatePrescription` are not registry entries (only `variable_rate_apply` is) | source-verified | Pass |

## Full trace

### 1. Discovery

`scout_field` is a `field_work` entry (order 18-group), `scout_field_visit` is an info-economy entry (order 81), `soil_test` is a field-work entry (order 18), and `variable_rate_apply` is a field-work entry at order 16.6. `get_scouting_history` (order 81.5) and `get_soil_report` (observe order 20) are the read side. All are provider-visible and phase-gated only by `M/A/E` (mutations) or `*` (reads).

### 2. Reachability

All are reachable on the opening field: `F-001` has a crop only after planting, so `scout_field` returns `NO_CROP` until a stand exists; `scout_field_visit` has no crop prerequisite (it scouts the field and records focus-specific reads); `soil_test` needs only a field id and the run seed, which the dispatcher supplies. Zones `Z-01`/`Z-02` exist at opening.

### 3. Execution and mutation

- `scout_field` computes seeded pressure components for the field/crop, applies profile selection through `field-work-advisory.ts#pestProfileForCrop` → `pests.ts#profileForCropState`, computes `fieldPestQuality`, applies a ±12% noise scaled by the sensor/subscription multiplier to the *returned* values, and appends an entry to `field.scoutingHistory` (12-entry cap). Cash: none.
- `scout_field_visit` charges `scoutingCostCents(acres)` and `scoutingOwnerHours(acres)` (cash via `payCash`, hours via `addOwnerHours`), constructs a noisy `ScoutingRecord` (`createScoutingRecord`), appends it to `info.scoutingHistory`, and mirrors it onto the field's public scouting history with a treatment decision from the noisy values (`pestTreatmentDecision`).
- `soil_test` builds the lab record (`createSoilTestRecord`), posts the composite fee (`professional_fees`/`cash`), and for precision grid immediately writes `managementZones` and `prescriptions` from the derived zone plan. `resultsAvailable` is normally false at submission (turnaround ≥ 1 business day), so the response says `prescriptionsPending: true`.

### 4. Settlement

- At Night, `settleSoilTestNitrateCredits` walks each field's tests, applies the 30-day-half-life credit under active growth once, and stamps `nitrateCreditSettlement`; `assertSoilTestRecord` rejects a settlement dated before availability.
- `variable_rate_apply` reports per-zone outcomes before mutating; `zoneRates[]` is capped at 25, zones resolve across realism and management-zone seams (`fieldZoneIds`), and duplicate lime zones return `DUPLICATE_ZONE`.
- `fertilise_field` binds the planned rate per acre, converts to nutrients at completion (`fertilizer.ts#fertilizerNutrientApplication`), and posts fuel/input costs through the scheduler.

### 5. Observation

`get_field_status`/`get_zone_detail` append establishment factors, water budget, irrigation window, predicted harvest moisture and weed/resistance/carryover alerts; pending grid tests hide the zone/prescription rows. `get_scouting_history` returns paid records plus field-walk observations, summaries and pagination. `get_soil_report` renders the composite table and the IDW surface.

### 6. Ledger and NAV

Soil-test fees debit `professional_fees`; VRA persistence posts no cash by itself (it is a plan) except lime, which creates spreader-gated work orders that settle soil pH through `apply_lime` mechanics. Nitrate credit changes soil nitrogen (a NAV input through crop value), posted once.

### 7. Invariants

`assertSoilTestRecord` validates dates, model version, cores, uncertainty multiplier, warning consistency, turnaround, composite count/area, cost, and grid locations. `assertImageryState` and the sensing invariant bound the info seams. The pending prescription leak does not violate an invariant, because the field record is structurally valid; it is a disclosure-policy gap.

### 8. Repeatability

Tests are idempotent by id (`ST-<field>-<year>-<day>-<n>`) and replayed ids are detected; VRA ids are deterministic per field/zone/product/day so a replay is a no-op. A second grid test in the same year overwrites the management zones and prescriptions (a new plan), which is legal but destroys the earlier zone plan (see PAF-03 notes).

## Issues

- **PAF-03** (Medium): pending precision-grid prescriptions readable via `get_fields`.
- **PAF-06** (Medium): exact un-noised pressure persisted by `scout_field`.
- **PAF-08** (Medium): moisture sensor-kind list drift between walk and visit.
- **PAF-11** (Low): `soil_test` cash write by subtraction.
