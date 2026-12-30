# 3. Ground truth

## Scope

`scout_field`, `scout_field_visit`, `soil_test`; trace sampling conditions, turnaround, nitrate credit, composite/grid modes, management-zone creation, `buildManagementZones`, `variableRatePrescription`, and `variable_rate_apply` without presenting engine helpers as public tools.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `scout_field` (`field_work`, action `scout`, phase `*`) | `fieldWorkToolEntries` order 17.5; generated schema | free noisy walk: `pestPressureComponents`, `fieldPestQuality`, `pestEpidemiologyAdvice`, seeded noise; appends `field.scoutingHistory` (12 max, unique ids) | none | `field.scoutingHistory`; optional zone `pestLevel`/`diseaseLevel`/`lastScouted` | observed weeds/insects/disease/quality, `expectedLossPct`, `recentlyTreated`, resistance, beneficial releases, weed ladder | none | `src/farmbench/tools/registry/field-work.ts` line 708 | source-verified |
| Exposed | `scout_field_visit` (`observe`, action `scout_visit`, phase `*`) | `infoEconomyToolEntries` order 81 | `scoutingCostCents` (1,500¢ + 25¢/acre) + `scoutingOwnerHours`; `createScoutingRecord` with sensor×subscription noise; appends both `info.scoutingHistory` and the field observation | none | `info.scoutingHistory`, `field.scoutingHistory` | noisy values with precision/error band + economic `treatment` | debit `professional_fees`, credit `cash` | `src/farmbench/engine/scouting.ts#createScoutingRecord`; `info-economy.ts` line 709 | source-verified |
| Exposed | `get_scouting_history` (`observe`, phase `*`, read) | order 81.5 | pure read, merges walks + paid visits, paginated | none | none | summaries + latest reads | none | `info-economy.ts` line 873 | source-verified |
| Exposed | `soil_test` (`field_work`, action `soil_test`, phase `*`) | order 18; hand-written `schemaWithExtraArgs` including `samplingConditions`, `samplingMode`, `zoneId`, `workerId` | validates field/mode/zone; `soilTestSamplingConditions` derived from state (caller conditions echoed as ignored); `createSoilTestRecord`; `precisionGridPrescription`; posts ledger; optional worker hours | `settleSoilTestNitrateCredits` on Night (`finance-system.ts` → `settleStripTrialsNight`) | `field.soilTests`; `managementZones`/`prescriptions` written on submission (see PA6-08); `nitrateCreditSettlement` stamp | return includes `compositeCount`, `turnaroundBusinessDays`, `availableAt`, `warnings`, `appliedNitrateCreditKgHa`, `prescriptionsPending` | debit `professional_fees`, credit `cash` | `src/farmbench/engine/soil-test.ts#createSoilTestRecord` (355), `#soilTestResultAvailable` (446), `#addSoilTestBusinessDays` (328), `#interpolateSoilTestIdw` (593); `field-work.ts` line 1072 | source-verified |
| Exposed | `variable_rate_apply` (`field_work`, action `variable_rate`, phase `M/A/E`) | `variableRateApply` order 16.6 | validates batch ≤25, unknown field/zone, duplicate lime zone; non-lime writes `prescriptions` + `zoneApplicationLogs`; lime routes to `createLimeVraWorkOrders` | none (lime creates work orders) | `field.prescriptions` (id `RX-VRA-...`, status `applied`), `zoneApplicationLogs` | per-entry results + `prescriptionIds` + `applicationLog` | fertilizer entry has **no** ledger/inventory movement | `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` (line 23) | source-verified |
| Reachable | `soil_test` precision mode | `samplingMode: 'precision_grid'`; `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:'precision_grid'` | — | — | `soilTestCompositeCount` = `max(1, ceil(acres/2.5))`, 7 cores | pending zones withheld | — | `soil-test.ts#soilTestCompositeCount` (229) | source-verified |
| Executed | soil test result gating | `soilTestResultAvailable` checks `clock >= availableAt`; `addSoilTestBusinessDays` skips weekends (25/60/15 split) | — | Night settles credit once (stamped) | nitrate credit `soilTestNitrateCredit` (30-day half-life under crop, null when invalidated) | pending result code + `availableAt` | credit applied to `field.soil.nitrogenKgHa` via `applyNutrientFlux` | `soil-test.ts` lines 320–593; `soil-test.ts#settleSoilTestNitrateCredits` (533) | source-verified |
| Effective | management zones & prescriptions | `buildManagementZones` (deterministic sort, 1–6 equal-acre quantile groups, default 3) → `variableRatePrescription` (P/K/N tiers; `kgHaToLbAc` 0.892179) → `prescriptionToFieldLines` (`status:'planned'`, `unit:'lb/ac'`) | — | — | `field.managementZones`, `field.prescriptions` | `get_field_status`/`get_zone_detail` disclose once available | — | `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones` (74), `#variableRatePrescription` (216) | source-verified |
| Effective | normal `fertilise_field` consumption | `createFertilizerWorkOrder` filters `status === 'planned'` and computes one `prescriptionRatePerAcre` field-weighted mean; `variable_rate_apply` lines are `status === 'applied'` | — | activation via `maybeActivateCropWorkOrder(..., requireRunnable:true)` | work order `effectData` carries `prescriptionIds` (planned only) | `rateSource` `manual`/`prescription` | inventory reserved/consumed at completion | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (1407), lines 1488–1520 | source-verified |
| Observable / Recoverable | invalid sample conditions | `assessSoilTestSamplingConditions` flags fertilizer/manure <28 d (voids all), WFPS >0.9 or >50 mm rain (voids nitrate); doubles uncertainty | — | — | `invalidatedAnalytes` persisted | `warnings` returned; nitrate credit returns `null` not a fabricated number | — | `soil-test.ts#assessSoilTestSamplingConditions` (260) | source-verified |
| Settled / Durable | invariants | `assertSoilTestRecord` validates dates, settlement timing, expected cores; `assertStripTrials`; `infoNotExpired` calendar | — | — | bounded history; `nitrateCreditSettlement` once | — | nitrate credit changes soil N | `soil-test.ts#assertSoilTestRecord` (659) | source-verified |

## Trace

- **Scouting.** `scout_field` produces a same-day noisy read of weeds/insects/disease and quality; `scout_field_visit` charges 1,500¢ + 25¢/acre and 0.5–4 owner hours and returns a precision-scored observation plus an economic treatment flag. Sensor/subscription noise feeds both. Neither writes settlement inputs directly.
- **Soil test.** `createSoilTestRecord` derives `compositeCount`, seeded 1/2/3-business-day turnaround (`soilTestTurnaroundDays`), per-composite analyte draws and state-derived sampling-condition warnings. The `soil_test` handler ignores caller `samplingConditions` (echoed) and uses `soilTestSamplingConditions` from application history, soil water and rainfall.
- **Precision grid.** `precision_grid` builds 2.5-acre grid composites, `precisionGridPrescription` groups them via deterministic quantile zones (addresses `Z-01…`) and `persistVariableRateToField` writes `managementZones` + `prescriptions` (status `planned`, `unit:'lb/ac'`, `kgHaToLbAc` conversion). Pending-zone reads are withheld (`get_field_status` `prescriptionsPending`; `get_zone_detail` `SOIL_TEST_PENDING`).
- **VRA application.** `variable_rate_apply` validates a batch, writes idempotent `RX-VRA-...` prescriptions with **status `applied`** and `zoneApplicationLogs`, and returns per-zone `prescriptionIds`. Lime entries create priced spreader-gated work orders from zone pH. Non-lime entries post no ledger entry and draw no inventory.
- **Consumption gap.** `createFertilizerWorkOrder` only reads `status === 'planned'` lines. A `variable_rate_apply` line is therefore invisible to a subsequent `fertilise_field` with no explicit rate, and even planned lines are reduced to one field-weighted `prescriptionRatePerAcre` value rather than the requested zone's own rate. See **PA6-01**.
- **Nitrate credit.** `settleSoilTestNitrateCredits` runs from `settleStripTrialsNight` on every Night tick (`finance-system.ts` line ~187), applying credit once and stamping the record so it cannot double-apply. Decision use is advisory (`get_corn_mrtn_n_rate_band`, `createFertilizerWorkOrder` warning).

## Stage verdict

**Partially functional.**

- Exposed / Reachable / Executed: yes — sampling, grid mode, turnaround, nitrate credit and pending-result handling all exist.
- Effective: **fails** — VRA plans are not consumed by `fertilise_field` (PA6-01); and free field status already publishes the exact soil truth the test is meant to reveal (PA6-02).
- Observable / Recoverable: yes — specific warnings, `SOIL_TEST_PENDING`, core counts and `availableAt`.
- Settled / Durable: yes — nitrate credit is applied once on Night and stamped; records validated by invariants.
- Repeatable: yes — new tests can be submitted; history is bounded.

### Related findings

- **PA6-01** (High): `variable_rate_apply` plans are inert to `fertilise_field`.
- **PA6-02** (High): free field status publishes exact soil truth.
- **PA6-08** (Low): precision-grid submission clobbers previous management zones before the lab result is available.
