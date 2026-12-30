# 6. Interaction with the enterprise it serves

## Scope

Search for a live consumer of this pump's condition: `structureProvidesService`
is called only for barn/shed and `failedStorageSpoilageFactor` only for a
linked bin, silo or flower cooler. If no live read consumes the `pump`
condition, record that as the finding rather than assuming the interaction
exists; if one does, require it to change persisted service state and not only
publish a notice.

## Verdict

**Partially functional.** There is a real live consumer of the pump's
condition: `waterSystemStatus` derives `pumpServiceFactor` from
`infrastructureKindFactor(state, 'pump')` and zeroes stock-water supply on a
failed pump; the herd tick and the watering tool gate consume it. Irrigation,
however, consumes only the boolean `failed` flag at order time (new orders),
not the pump's condition or a live service derate, and an in-flight order
ignores even the failure. The persisted general field derate
(`field.infrastructureServiceFactor`) has no reader. The pump is also a
third parallel water book beside `state.water.wells` and the `water_system`
structure.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `structureProvidesService` | n/a | source-verified | applies to `state.structures` (barn/shed/cooler); not a pump consumer |
| `failedStorageSpoilageFactor` | n/a | source-verified | only `grain_bin` / `silo` / `flower_cooler` (`infrastructure-assets.ts` 1387–1422) |
| Stock water consumer | **pass (live)** | source-verified | `waterSystemStatus` sets `pumpServiceFactor = infrastructureKindFactor(state,'pump')` and `failed = ... || serviceFactor <= 0`; `supplyL = round(reserve × (1 − freeze) × serviceFactor)` (`water-operations.ts` 274–329) |
| Stock water settlement | **pass (live)** | source-verified | `livestock-tick.ts#herdHasTickReserves` uses `water.supplyL` vs `waterNeedL` and emits `STOCK_WATER_PUMP_FAILED` naming `failedPumpAssetIds` (405–445) |
| Stock water tool gate | **pass (live)** | source-verified | `manage_livestock` (`registry-livestock.ts` 2148–2175) and `manage_animal_care` (`animal-care.ts` 429–455) refuse water actions with `PREREQUISITE` + `repair_infrastructure_asset` when `water.failed` |
| Irrigation new-order gate | **partial** | source-verified | `assertIrrigationOrderGates` checks `failedInfrastructureKinds` for `pump`/`well` → `IRRIGATION_ASSET_FAILED` (`field-work-irrigation-gates.ts` 40–60) |
| Irrigation delivery (condition) | **fail** | source-verified | `wellCapacityMm` reads `state.water.wells[].condition`, not the pump asset's `conditionPct`; a pump at condition 25 (not failed) does not derate irrigation (`water-rights.ts` 366–384) |
| Irrigation in-flight (failure) | **fail** | source-verified | `applyIrrigateCompletion` never checks the pump asset; `pumpDependentOrdersGate` is notice-only (PUMP-02) |
| General field derate | **fail** | source-verified | `field.infrastructureServiceFactor` is written by `applyInfrastructureServiceDerates` but has no reader (`infrastructure-service.ts` 262–291) (PUMP-05) |
| Parallel water books | **finding nuance** | source-verified | `state.water.wells` (irrigation capacity), `state.structures.water_system` (structure condition), and `extendedSystems.infrastructure.assets` (pump/well fail flag and condition) are three separate authorities |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status`, `manage_livestock` water actions, `manage_animal_care` water task, `irrigate_field` gate | source-verified |
| Exact schema | stock-water reads carry no pump args; `irrigate_field` gate reads the business args | source-verified |
| Availability predicate | active whenever an infrastructure asset or herd seam exists | source-verified |
| Dispatcher | action handlers call the shared helpers (`waterSystemStatus`, `failedInfrastructureKinds`, `infrastructureKindFactor`) | source-verified |
| Handler | `registry-livestock.ts` 2148, `animal-care.ts` 429, `foundation.ts` 407, `field-work-irrigation-gates.ts` 40 | source-verified |
| Engine mutation | `waterSystemStatus` (read-only), `herdHasTickReserves` (Night notice + feed/water gating), irrigation gate (rejection) | source-verified |
| Scheduler/Night caller | `livestock` tick consumes `waterStatus.supplyL`; `applyPumpDependentOrderExposure` runs at Night | source-verified |
| Persisted state & invariants | pump failure/condition on the asset; `stockWaterClearDay`, `waterReserveL` on the herd | source-verified |
| Observation/alert | `waterServiceAvailable` in status; `STOCK_WATER_PUMP_FAILED` notice; asset watch `serviceState` | source-verified |
| Ledger/NAV settlement | pump condition drives `infrastructureAssetNavValueCents`; stock water shortage causes herd condition/mortality reads (not a direct ledger entry) | source-verified |
| Exact source symbols | `waterSystemStatus`, `infrastructureKindFactor`, `failedInfrastructureKinds`, `assertIrrigationOrderGates`, `herdHasTickReserves` | source-verified |

## Notes

- The pump's condition is genuinely consumed (stock water), satisfying the
  "not only a notice" requirement on that side.
- The stock-water consumer treats any pump (even one field-scoped) as the
  farm-wide yard supply; see PUMP-10.
- The doc says a failed pump stops "irrigation and stock water"; for irrigation
  this is true only for *new* orders.

