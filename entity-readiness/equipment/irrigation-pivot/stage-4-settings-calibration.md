# Stage 4 — Settings and calibration (best and worst)

**Stage verdict: Partially functional / Not functional (pivot-specific).** Uniformity tracking (`inspect_pivot`) and field-water clamping are live, but there is no irrigation calibration kind and `configure_machine` records no field or application rate; over-application is only a silent energy cost [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` live | source-verified | `engine/calibration.ts:35-40,56-63`; `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-178` | Pass (generic) |
| Pivot calibration via `calibrate_equipment` | source-verified | `CALIBRATION_KINDS = [planter,sprayer,combine,tyres]`; `kind:'irrigation'` → `VALIDATION_ERROR` (`machinery-logistics.ts:76-90`) | **Fail (IP-04)** |
| `configure_machine` records field and rate | source-verified | `registry/machinery-configure.ts:315-334` stamps attachment/header/seedPlate/ballast/tyre/weight only; no field or application-rate key | **Fail (IP-03)** |
| Correct rate matched to ET deficit / field capacity | source-verified | `applyIrrigateCompletion` applies `effectData.mm` clamped to remaining right/well (`:959-962`) and soil to field capacity (`:1060-1063`); stage weight/uniformity/setback multiply only the *soil* effect (`:979-1018`) | Partial |
| Over-application visible as wasted water/cost | source-verified | Energy cost uses full `appliedMm` (`:1026-1036`); soil gains only clamped `effectiveMm`; no wasted-water notice or field record (only an `irrigation_allocation` violation for right overshoot, `:967-974`) | **Partial (IP-05)** |
| Stale calibration has consequence | source-verified | `applyCalibrationConsequences` (`machinery-system.ts:620-718`) runs for known kinds only; pivot has no kind | **Fail (IP-04)** |

## Full trace

- **Public tool/action + schema.** `calibrate_equipment` (`machinery`, `calibrate`, `M/A/E`, `machinery-logistics.ts:41-50`), schema `#tools.calibrate_equipment` includes `kind`, `machineId`, `workerId`. `configure_machine` schema `#tools.configure_machine` has no field/rate key. `inspect_pivot` (`field_work`, `inspect`, `*`, `field-work.ts:264-272`) schema uses `field_id`/`fieldId`, `uniformityPct`/`uniformity_pct`, `service`.
- **Registration/availability.** `calibrateToolEntry` and `configureMachineToolEntry` each spread once into `machineryToolEntries` (`tools/registry/machinery.ts:679,841`); `inspect_pivot` once in `fieldWorkToolEntries`. `providerVisibleTools` keeps all.
- **Handler.** `calibrate_equipment`: legacy +1 condition when no kind (`:64-75`), kind validation (`:76-90`), worker-hours via `updateWorkerDay` (`:95-142`), `calibrationDays[kind] = dayOrdinal(...)` (`:143-154`). `inspect_pivot`: `walkPivotInspection(metered)` and `service` clears clogs to 95 (`:296-316`).
- **Engine mutation.** `machine.calibrationDays[kind]` stamped; `field.pivotUniformityPct` stamped by `inspect_pivot`; `applyIrrigateCompletion` writes `soil.waterMm` and zone water.
- **Scheduler/Night caller.** `applyCalibrationConsequences` (`machinery-system.ts:620-718`, called at `:297`) consumes only declared kinds; Night cold-exposure/lay-up at `:305-309`.
- **Persisted state + invariants.** `MachineState.calibrationDays` (`land-state.ts:65-70`); `FieldState.pivotUniformityPct` (`field-state.ts:161`) validated 0..100 (`invariants-foundation.ts:121-122`).
- **Observation/alert.** `CALIBRATION_STATUS` notice (`machinery-system.ts:334-352`); `PIVOT_UNIFORMITY` notice on under-watering (`water-rights.ts:1098-1125`); `get_machinery_status` publishes `calibrationDays` and uniformity-derived water-effect indirectly.
- **Ledger/NAV settlement.** Calibration labour accrues pay but no cash posting for irrigation; over-application posts `utilities`/`cash` at completion.
- **Exact source symbols.** `engine/calibration.ts#CALIBRATION_KINDS#CALIBRATION_INTERVAL_DAYS#calibrationDue`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry/field-work.ts#fieldWorkToolEntries#inspect_pivot`; `engine/water-rights.ts#applyIrrigateCompletion#walkPivotInspection#pivotUniformityFactor`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass (generic) · Effective **Fail (pivot)** · Observable Partial · Settled Pass · Repeatable Partial.

## Finding links

`IP-04`, `IP-05`, `IP-03`, `IP-08`. All **source-verified**.
